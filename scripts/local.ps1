# Dot-source in a checkout that has a private rustup installation.
$root = Split-Path -Parent $PSScriptRoot
$localCargo = Join-Path $root '.local/cargo'
if (Test-Path -LiteralPath (Join-Path $localCargo 'bin/cargo.exe')) {
    $env:RUSTUP_HOME = Join-Path $root '.local/rustup'
    $env:CARGO_HOME = $localCargo
    $env:PATH = (Join-Path $localCargo 'bin') + [IO.Path]::PathSeparator + $env:PATH
}
if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    throw 'Install Rust from rustup.rs or make cargo available in this shell.'
}
