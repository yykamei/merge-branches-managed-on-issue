import { buildExec } from "../src/exec"
import { deleteBranch } from "../src/git"

vi.mock("../src/exec", () => ({ buildExec: vi.fn() }))

describe("deleteBranch", () => {
  const exec = vi.fn()

  beforeEach(() => {
    exec.mockReset()
    exec.mockResolvedValue({ exitCode: 0, stdout: "" })
    vi.mocked(buildExec).mockReturnValue({ exec, script: vi.fn() })
  })

  const params = {
    workingDirectory: "/foo",
    shell: ["bash", "-eo", "pipefail"],
    modifiedBranchSuffix: ".modified",
    baseBranches: ["staging"],
  }

  it("validates the target and base branch names", async () => {
    await deleteBranch("feature/add-something", params)

    expect(exec).toHaveBeenNthCalledWith(
      1,
      "git",
      ["check-ref-format", "--allow-onelevel", "feature/add-something"],
      {},
      true,
    )
    expect(exec).toHaveBeenNthCalledWith(2, "git", ["check-ref-format", "--allow-onelevel", "staging"], {}, true)
  })

  it.each(["-feature", "+feature", "", "--branch", "-c", "-", "--allow-onelevel"])(
    "rejects the invalid branch name %o before invoking git",
    async (name) => {
      await expect(deleteBranch(name, params)).rejects.toThrow(`The branch name "${name}" is invalid`)
      expect(exec).not.toHaveBeenCalled()
    },
  )

  it("rejects a branch name that git check-ref-format does not accept", async () => {
    exec.mockResolvedValueOnce({ exitCode: 1, stdout: "" })

    await expect(deleteBranch("feature/add-something", params)).rejects.toThrow(
      'The branch name "feature/add-something" is invalid',
    )
  })
})
