// PowerShell để dán thẳng vào cửa sổ Run as administrator trên máy Windows của con.
// Bọc trong & { } để dán nhiều dòng vẫn chạy một lần, và `return` không đóng cửa sổ.

const HEADER = `& {
$ErrorActionPreference = 'Stop'
$me = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
if (-not $me.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { Write-Host 'Hãy mở PowerShell bằng Run as administrator.'; return }
$browsers = 'msedge.exe', 'firefox.exe', 'browser.exe', 'opera.exe', 'brave.exe', 'vivaldi.exe'
$ifeo = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Image File Execution Options'
$chrome = 'HKLM:\\SOFTWARE\\Policies\\Google\\Chrome'`;

/** Tách danh sách email; null nếu trống hoặc có email sai. Chặn luôn ký tự lạ lọt vào script chạy quyền admin. */
export function parseEmails(input: string): string[] | null {
  const emails = input.split(/[\s,;]+/).filter(Boolean);
  return emails.length > 0 && emails.every((e) => /^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+$/.test(e)) ? emails : null;
}

export function blockScript(emails: string[]): string {
  const pattern = emails.map((e) => e.replace(/[.+]/g, "\\$&")).join("|");
  return `${HEADER}
foreach ($b in $browsers) {
  if (-not (Test-Path "$ifeo\\$b")) { New-Item -Path "$ifeo\\$b" | Out-Null }
  Set-ItemProperty -Path "$ifeo\\$b" -Name Debugger -Value "$env:SystemRoot\\System32\\systray.exe"
}
if (-not (Test-Path $chrome)) { New-Item -Path $chrome -Force | Out-Null }
Set-ItemProperty -Path $chrome -Name BrowserSignin -Value 2 -Type DWord
Set-ItemProperty -Path $chrome -Name BrowserGuestModeEnabled -Value 0 -Type DWord
Set-ItemProperty -Path $chrome -Name BrowserAddPersonEnabled -Value 0 -Type DWord
Set-ItemProperty -Path $chrome -Name IncognitoModeAvailability -Value 1 -Type DWord
Set-ItemProperty -Path $chrome -Name RestrictSigninToPattern -Value '(${pattern})' -Type String
Write-Host 'Đã chặn xong. Hãy khởi động lại máy.'
}
`;
}

export const UNBLOCK_SCRIPT = `${HEADER}
foreach ($b in $browsers) { Remove-ItemProperty -Path "$ifeo\\$b" -Name Debugger -ErrorAction SilentlyContinue }
foreach ($n in 'BrowserSignin', 'BrowserGuestModeEnabled', 'BrowserAddPersonEnabled', 'IncognitoModeAvailability', 'RestrictSigninToPattern') {
  Remove-ItemProperty -Path $chrome -Name $n -ErrorAction SilentlyContinue
}
Write-Host 'Đã gỡ chặn. Hãy khởi động lại Chrome.'
}
`;
