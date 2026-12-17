import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it } from 'vitest'

const execFileAsync = promisify(execFile)
const scriptPath = path.resolve(process.cwd(), 'scripts/build-test-report.cjs')

const tempDirs: string[] = []

function makeTempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'bb-frontend-report-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  }
})

describe('build-test-report script', () => {
  it('generates PASSED HTML and JSON outputs from Vitest JSON', async () => {
    const dir = makeTempDir()
    const vitestJsonPath = path.join(dir, 'vitest.json')
    const outDir = path.join(dir, 'site')

    writeFileSync(
      vitestJsonPath,
      JSON.stringify({
        success: true,
        numTotalTests: 1,
        numPassedTests: 1,
        numFailedTests: 0,
        numPendingTests: 0,
        numTodoTests: 0,
        testResults: [
          {
            name: path.join(dir, 'src', 'lib', 'sample.test.ts'),
            status: 'passed',
            startTime: 1000,
            endTime: 1120,
            assertionResults: [
              {
                title: 'validates guard',
                fullName: 'sample > validates guard',
                status: 'passed',
                duration: 12,
                failureMessages: [],
              },
            ],
          },
        ],
      }),
      'utf8',
    )

    await execFileAsync(process.execPath, [scriptPath], {
      env: {
        ...process.env,
        REPO_ROOT: dir,
        VITEST_JSON_PATH: vitestJsonPath,
        OUT_DIR: outDir,
        REPORT_TITLE: 'Tumbass Frontend Tests',
        REPORT_SUBTITLE: 'React + Vite',
        REPORT_SCOPE_NOTE: 'Frontend Vitest only',
        PAGES_URL: 'https://d-arsya.github.io/dicoding-capstone-frontend/',
        FETCH_HISTORY: 'false',
        STEP_LINT: 'success',
        STEP_FORMAT: 'success',
        STEP_TYPECHECK: 'success',
        STEP_TEST: 'success',
        STEP_BUILD: 'success',
        GITHUB_REPOSITORY: 'd-arsya/dicoding-capstone-frontend',
        GITHUB_SHA: 'abcdef1234567890',
        GITHUB_REF_NAME: 'main',
        GITHUB_EVENT_NAME: 'push',
        GITHUB_RUN_ID: '201',
        GITHUB_RUN_NUMBER: '15',
        GITHUB_RUN_ATTEMPT: '1',
      },
    })

    const summary = JSON.parse(
      readFileSync(path.join(outDir, 'summary.json'), 'utf8'),
    ) as {
      status: string
      counts: { filesTotal: number; testsPassed: number }
    }
    expect(summary.status).toBe('PASSED')
    expect(summary.counts.filesTotal).toBe(1)
    expect(summary.counts.testsPassed).toBe(1)

    const html = readFileSync(path.join(outDir, 'index.html'), 'utf8')
    expect(html).toContain('Tumbass Frontend Tests')
    expect(html).toContain('src/lib/sample.test.ts')
  })

  it('guards against zero-test false-green even if test outcome reports success', async () => {
    const dir = makeTempDir()
    const vitestJsonPath = path.join(dir, 'vitest.json')
    const outDir = path.join(dir, 'site')

    writeFileSync(
      vitestJsonPath,
      JSON.stringify({
        success: true,
        numTotalTests: 0,
        numPassedTests: 0,
        numFailedTests: 0,
        numPendingTests: 0,
        numTodoTests: 0,
        testResults: [],
      }),
      'utf8',
    )

    await execFileAsync(process.execPath, [scriptPath], {
      env: {
        ...process.env,
        REPO_ROOT: dir,
        VITEST_JSON_PATH: vitestJsonPath,
        OUT_DIR: outDir,
        REPORT_TITLE: 'Tumbass Frontend Tests',
        REPORT_SUBTITLE: 'React + Vite',
        REPORT_SCOPE_NOTE: 'Frontend Vitest only',
        FETCH_HISTORY: 'false',
        STEP_LINT: 'success',
        STEP_FORMAT: 'success',
        STEP_TYPECHECK: 'success',
        STEP_TEST: 'success',
        STEP_BUILD: 'success',
        GITHUB_REPOSITORY: 'd-arsya/dicoding-capstone-frontend',
        GITHUB_SHA: 'abcdef1',
        GITHUB_REF_NAME: 'main',
        GITHUB_EVENT_NAME: 'push',
        GITHUB_RUN_ID: '202',
        GITHUB_RUN_NUMBER: '16',
        GITHUB_RUN_ATTEMPT: '1',
      },
    })

    const summary = JSON.parse(
      readFileSync(path.join(outDir, 'summary.json'), 'utf8'),
    ) as { status: string; reason: string }
    expect(summary.status).toBe('FAILED')
    expect(summary.reason).toContain('Zero tests executed')
  })
})
