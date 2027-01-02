; Inno Setup source for the staged LivePlay Windows x64 release.
; LivePlay icon and wizard small image come from owner-provided assets; large wizard artwork uses Inno defaults.
#define AppName "LivePlay"
#define AppVersion GetEnv("LIVEPLAY_APP_VERSION")
#define FileVersion GetEnv("LIVEPLAY_FILE_VERSION")
#define PayloadDir GetEnv("LIVEPLAY_PAYLOAD_DIR")
#define OutputDir GetEnv("LIVEPLAY_OUTPUT_DIR")
#define AssetsDir GetEnv("LIVEPLAY_ASSETS_DIR")
#define WebView2Bootstrapper GetEnv("LIVEPLAY_WEBVIEW2_BOOTSTRAPPER")
#define DevMode GetEnv("LIVEPLAY_DEV_MODE")

#if AppVersion == ""
  #error "LIVEPLAY_APP_VERSION must be provided by packaging/release-folder.mjs"
#endif
#if FileVersion == ""
  #error "LIVEPLAY_FILE_VERSION must be provided by packaging/release-folder.mjs"
#endif
#if PayloadDir == ""
  #error "LIVEPLAY_PAYLOAD_DIR must be provided by packaging/release-folder.mjs"
#endif
#if OutputDir == ""
  #error "LIVEPLAY_OUTPUT_DIR must be provided by packaging/release-folder.mjs"
#endif
#if AssetsDir == ""
  #error "LIVEPLAY_ASSETS_DIR must be provided by packaging/release-folder.mjs"
#endif
#if WebView2Bootstrapper == ""
  #error "LIVEPLAY_WEBVIEW2_BOOTSTRAPPER must be provided by packaging/release-folder.mjs"
#endif

[Setup]
AppId={{D386434F-16B6-4F6C-9C63-AF6F70D44289}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher=Intisari Apps
DefaultDirName={localappdata}\Programs\LivePlay
DefaultGroupName=LivePlay
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir={#OutputDir}
#if DevMode == "1"
OutputBaseFilename=LivePlay-Setup-Dev-v{#AppVersion}
#else
OutputBaseFilename=LivePlay-Setup-v{#AppVersion}
#endif
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
SetupIconFile={#AssetsDir}\liveplay.ico
UninstallDisplayIcon={app}\LivePlay.Operator.exe
WizardSmallImageFile={#AssetsDir}\wizard-small.png
Uninstallable=yes
VersionInfoCompany=Intisari Apps
VersionInfoDescription=LivePlay Windows Installer
VersionInfoProductName=LivePlay
VersionInfoProductVersion={#FileVersion}
VersionInfoVersion={#FileVersion}

[Code]
function InitializeSetup(): Boolean;
var
  Release: Cardinal;
begin
  Result := True;
  if (not RegQueryDWordValue(HKLM64, 'SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full', 'Release', Release)) or (Release < 394802) then
  begin
    MsgBox('LivePlay memerlukan .NET Framework 4.6.2 atau lebih baru. Perbarui Windows lalu jalankan Setup kembali.', mbError, MB_OK);
    Result := False;
  end;
end;

function WebView2RuntimeInstalled(): Boolean;
var
  Version: string;
begin
  Result := RegQueryStringValue(HKLM64, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Version) and (Version <> '');
  if not Result then
    Result := RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Version) and (Version <> '');
end;

[Files]
Source: "{#PayloadDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#WebView2Bootstrapper}"; DestDir: "{tmp}"; Flags: deleteafterinstall

[Icons]
Name: "{group}\LivePlay"; Filename: "{app}\LivePlay.Operator.exe"; IconFilename: "{app}\LivePlay.Operator.exe"; WorkingDir: "{app}"
#if DevMode == "1"
Name: "{group}\LivePlay Dev (Terminal)"; Filename: "{app}\dev\Start LivePlay.cmd"; IconFilename: "{app}\LivePlay.Operator.exe"; WorkingDir: "{app}"
#endif
Name: "{autodesktop}\LivePlay"; Filename: "{app}\LivePlay.Operator.exe"; IconFilename: "{app}\LivePlay.Operator.exe"; WorkingDir: "{app}"

[Run]
Filename: "{tmp}\WebView2Bootstrapper.exe"; Parameters: "/silent /install"; StatusMsg: "Memastikan Microsoft WebView2 Runtime tersedia..."; Flags: waituntilterminated runasoriginaluser; Check: not WebView2RuntimeInstalled
Filename: "{app}\LivePlay.Operator.exe"; Description: "Jalankan LivePlay"; WorkingDir: "{app}"; Flags: postinstall nowait skipifsilent runasoriginaluser
