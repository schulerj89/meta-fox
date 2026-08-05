[CmdletBinding()]
param(
    [string]$Model = "muse-spark-1.2"
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$wrapper = "C:\Users\joshs\Projects\claude-meta-model-api\claude-meta.ps1"

if (-not (Test-Path -LiteralPath $wrapper)) {
    throw "Meta Spark wrapper was not found at $wrapper"
}

Set-Location -LiteralPath $repoRoot

$instruction = @'
Read META_SPARK_BRIEF.md in the current repository and execute it end-to-end now. You have full responsibility for the implementation, original creative decisions, generated assets, tests, visual/performance QA, git commit, and push. Work directly in this repo; do not merely plan or describe the game. Use the injected ELEVENLABS_API_KEY and OPENAI_API_KEY only through environment variables, never expose them. You may use subagents where they genuinely improve the result. Continue autonomously until every required deliverable and verification gate in the brief is complete, then give a concise factual final report.
'@

& $wrapper -Model $Model -ClaudeArgs @(
    "--dangerously-skip-permissions",
    "--permission-mode", "bypassPermissions",
    "-p", $instruction
)

exit $LASTEXITCODE
