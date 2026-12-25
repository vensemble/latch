import { beforeEach, describe, expect, it, vi } from "vitest"
import { BadFileError, encryptVault, deriveKey, newKdf, openVault, WrongPasswordError } from "./crypto"
import { importCsv, parseCsv } from "./csv"
import { audit, defaultGenerator, generatePassword, masterProblem, strength } from "./password"
import { VaultSession } from "./session"
import * as disk from "./file"
import { newItem, safeUrl, type LoginItem } from "./vault"

const PW = "lunar-Cactus-42-river"

describe("crypto", () => {
  it("round-trips, hides plaintext, rejects wrong password and tampering", async () => {
    const kdf = newKdf()
    const key = await deriveKey(PW, kdf)
    const text = await encryptVault({ secret: "hunter2-\u0442\u0430\u0439\u043d\u0430" }, key, kdf)
    expect(text).not.toContain("hunter2")
    expect((await openVault(text, PW)).value).toEqual({ secret: "hunter2-\u0442\u0430\u0439\u043d\u0430" })
    await expect(openVault(text, PW + "x")).rejects.toThrow(WrongPasswordError)

    const flipped = JSON.parse(text)
    flipped.data = (flipped.data[0] === "A" ? "B" : "A") + flipped.data.slice(1)
    await expect(openVault(JSON.stringify(flipped), PW)).rejects.toThrow(WrongPasswordError)

    const weakened = JSON.parse(text)
    weakened.kdf.memoryKiB = 8
    await expect(openVault(JSON.stringify(weakened), PW)).rejects.toThrow(BadFileError)
    await expect(openVault("{}", PW)).rejects.toThrow(BadFileError)
    await expect(openVault("oops", PW)).rejects.toThrow(BadFileError)
  })

  it("uses a fresh IV every time", async () => {
    const kdf = newKdf()
    const key = await deriveKey(PW, kdf)
    const a = JSON.parse(await encryptVault(1, key, kdf))
    const b = JSON.parse(await encryptVault(1, key, kdf))
    expect(a.cipher.iv).not.toBe(b.cipher.iv)
  })
})

describe("password", () => {
  it("generates requested shape", () => {
    for (let i = 0; i < 200; i++) {
      const p = generatePassword({ ...defaultGenerator, length: 8 })
      expect(p).toHaveLength(8)
      expect(p).toMatch(/[a-z]/)
      expect(p).toMatch(/[A-Z]/)
      expect(p).toMatch(/\d/)
      expect(p).not.toMatch(/[Il1O0o]/)
    }
    expect(generatePassword({ ...defaultGenerator, upper: false, digits: false, symbols: false })).toMatch(/^[a-z]{20}$/)
  })
  it("scores", () => {
    expect(strength("password123").score).toBe(0)
    expect(strength("aaaaaaaaaaaaaaaaaaaa").score).toBe(0)
    expect(strength(generatePassword(defaultGenerator)).score).toBeGreaterThanOrEqual(3)
    expect(masterProblem("qwerty123456")).not.toBeNull()
    expect(masterProblem(PW)).toBeNull()
  })
  it("audits weak, reused and old", () => {
    const mk = (password: string, passwordChangedAt = Date.now()) =>
      ({ ...newItem("login"), password, passwordChangedAt }) as LoginItem
    const r = audit([mk("123456"), mk("Vx9!kqPz7#LmWt2@"), mk("Vx9!kqPz7#LmWt2@"), mk("Rf5%hyNu8&JbCe3*", 0)])
    expect([r.weak.length, r.reused.length, r.old.length, r.score]).toEqual([1, 2, 1, 25])
  })
})

describe("csv and urls", () => {
  it("parses quotes and newlines", () => {
    expect(parseCsv('a,b\r\n"x,""y""","1\n2"\n')).toEqual([["a", "b"], ['x,"y"', "1\n2"]])
  })
  it("imports Chrome and NordPass", () => {
    expect(importCsv("name,url,username,password,note\nGit,https://github.com,me,p1,\n").items[0]).toMatchObject({
      type: "login", title: "Git", username: "me", password: "p1",
    })
    const np = importCsv(
      "name,url,username,password,note,cardholdername,cardnumber,cvc,expirydate\nV,,,,,ME,4111,123,01/30\nN,,,,hello,,,,\nFolder,,,,,,,,\n",
    )
    expect(np.items.map((i) => i.type)).toEqual(["card", "note"])
    expect(np.skipped).toBe(1)
    expect(() => importCsv("a,b\n1,2")).toThrow()
  })
  it("only allows http links", () => {
    expect(safeUrl("github.com")?.href).toBe("https://github.com/")
    expect(safeUrl("javascript:alert(1)")).toBeNull()
    expect(safeUrl("file:///c:/x")).toBeNull()
  })
})

describe("session", () => {
  let content = ""
  let failWith: string | null = null
  const handle = {
    name: "t.latch",
    queryPermission: async () => "granted",
    requestPermission: async () => "granted",
    getFile: async () => ({ text: async () => content }),
    createWritable: async () => {
      if (failWith) throw new DOMException("", failWith)
      let buf = ""
      return { write: async (t: string) => void (buf = t), close: async () => void (content = buf), abort: async () => {} }
    },
  } as unknown as FileSystemFileHandle

  beforeEach(() => {
    content = ""
    failWith = null
    vi.restoreAllMocks()
    vi.spyOn(disk, "pickNewFile").mockResolvedValue(handle)
    vi.spyOn(disk, "pickExistingFile").mockResolvedValue(handle)
    vi.stubGlobal("window", { showSaveFilePicker: () => {} })
  })
  const add = (s: VaultSession, title: string) =>
    s.mutate((d) => ({ ...d, items: [...d.items, { ...newItem("note"), title }] }))
  const titles = (s: VaultSession) => s.getState().data?.items.map((i) => i.title)

  async function opened() {
    // canUseDisk is computed on module load, so import a fresh copy with window stubbed
    vi.resetModules()
    const d = await import("./file")
    vi.spyOn(d, "pickNewFile").mockResolvedValue(handle)
    vi.spyOn(d, "pickExistingFile").mockResolvedValue(handle)
    const { VaultSession: Fresh } = await import("./session")
    const s = new Fresh() as VaultSession
    ;(await s.create(PW))()
    return { s, Fresh }
  }

  it("persists rapid edits and reopens", async () => {
    const { s, Fresh } = await opened()
    add(s, "a"); add(s, "b"); add(s, "c")
    await s.lock()
    expect(s.getState()).toMatchObject({ status: "locked", data: null, dirty: false })
    const other = new Fresh()
    await other.pick()
    await expect(other.unlock("wrong-password")).rejects.toThrow("Wrong master")
    await other.unlock(PW)
    expect(titles(other as VaultSession)).toEqual(["a", "b", "c"])
  })

  it("keeps unsaved edits (encrypted) across lock when the disk fails", async () => {
    const { s } = await opened()
    failWith = "NotFoundError"
    add(s, "draft")
    await s.lock()
    expect(s.getState()).toMatchObject({ status: "locked", dirty: true, problem: "missing", data: null })
    failWith = null
    await s.unlock(PW)
    expect(titles(s)).toEqual(["draft"])
    await s.retry()
    expect(s.getState()).toMatchObject({ dirty: false, problem: null })
  })

  it("detects a file changed elsewhere instead of overwriting it", async () => {
    const { s, Fresh } = await opened()
    const other = new Fresh() as VaultSession
    await other.pick()
    await other.unlock(PW)
    add(other, "theirs")
    await other.save()
    add(s, "mine")
    await s.save()
    expect(s.getState().problem).toBe("conflict")
    await s.reloadFromDisk()
    expect(titles(s)).toEqual(["theirs"])
  })

  it("creates in order, verifies the file, and unlocks only when told to", async () => {
    const { Fresh } = await opened()
    const s = new Fresh() as VaultSession
    const steps: string[] = []
    const open = await s.create(PW, async (step) => void steps.push(step))
    expect(steps).toEqual(["key", "encrypt", "write", "verify"])
    expect(s.getState().data).toBeNull()
    open()
    expect(s.getState()).toMatchObject({ status: "unlocked", dirty: false })
  })

  it("has no way to change the master password", () => {
    expect("changePassword" in VaultSession.prototype).toBe(false)
  })
})
