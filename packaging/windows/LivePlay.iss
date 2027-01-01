; Inno Setup source for the staged LivePlay Windows x64 release.
; Assets use Inno Setup defaults until approved LivePlay artwork is available.
#define AppName "LivePlay"
#define AppVersion GetEnv("LIVEPLAY_APP_VERSION")
#define FileVersion GetEnv("LIVEPLAY_FILE_VERSION")
#define PayloadDir GetEnv("LIVEPLAY_PAYLOAD_DIR")
#define OutputDir GetEnv("LIVEPLAY_OUTPUT_DIR")
#define GitCommit GetEnv("LIVEPLAY_GIT_COMMIT")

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
OutputBaseFilename=LivePlay-Setup-v{#AppVersion}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
Uninstallable=yes
VersionInfoCompany=Intisari Apps
VersionInfoDescription=LivePlay Windows Installer
VersionInfoProductName=LivePlay
VersionInfoProductVersion={#AppVersion}
VersionInfoVersion={#FileVersion}
VersionInfoComments=Git {#GitCommit}

[Files]
Source: "{#PayloadDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\LivePlay"; Filename: "{app}\Start LivePlay.cmd"; WorkingDir: "{app}"
Name: "{autodesktop}\LivePlay"; Filename: "{app}\Start LivePlay.cmd"; WorkingDir: "{app}"

[Run]
Filename: "{app}\Start LivePlay.cmd"; Description: "Jalankan LivePlay"; WorkingDir: "{app}"; Flags: postinstall shellexec nowait skipifsilent runasoriginaluser
