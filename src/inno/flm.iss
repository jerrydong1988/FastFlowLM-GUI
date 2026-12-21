[Setup]
; Unified Windows installer for FastFlowLM (CLI + Native Desktop GUI)
AppId={{8D6B5E2E-7C91-4E53-A1C9-6E93E8A44B21}
AppName=FastFlowLM
AppVersion=1.0.17.5
AppPublisher=FastFlowLM
AppPublisherURL=https://www.fastflowlm.com
AppSupportURL=https://github.com/ROCm/FastFlowLM
DefaultDirName={commonpf64}\flm
DefaultGroupName=FastFlowLM
DisableProgramGroupPage=no
UsedUserAreasWarning=no
OutputDir=output
OutputBaseFilename=FastFlowLM-Setup
Compression=lzma2/normal
SolidCompression=yes
ChangesEnvironment=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=no
SetupIconFile=logo.ico
UninstallDisplayIcon={app}\FastFlowLM.exe
UninstallDisplayName=FastFlowLM

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

; Earlier releases shipped these license files; remove them on upgrade.
[InstallDelete]
Type: files; Name: "{app}\LICENSE_BINARY.txt"
Type: files; Name: "{app}\LICENSE_RUNTIME.txt"

[Files]
#include "stage\files.iss"

[Icons]
Name: "{group}\FastFlowLM"; \
    Filename: "{app}\FastFlowLM.exe"; \
    WorkingDir: "{app}"; \
    IconFilename: "{app}\logo.ico"; \
    IconIndex: 0; \
    Comment: "Launch FastFlowLM Desktop"

Name: "{group}\FastFlowLM Terminal (CLI)"; \
    Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; \
    Parameters: "-NoExit -Command ""Write-Host 'FastFlowLM CLI Ready — run flm --help' -ForegroundColor Cyan"""; \
    WorkingDir: "{app}"; \
    IconFilename: "{app}\logo.ico"; \
    IconIndex: 0; \
    Comment: "Open PowerShell ready for flm CLI"

Name: "{commondesktop}\FastFlowLM"; \
    Filename: "{app}\FastFlowLM.exe"; \
    WorkingDir: "{app}"; \
    IconFilename: "{app}\logo.ico"; \
    IconIndex: 0; \
    Comment: "Launch FastFlowLM Desktop"; \
    Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut for FastFlowLM"; GroupDescription: "Additional options:"
Name: "autostart"; Description: "Launch FastFlowLM minimized to system tray at Windows startup"; GroupDescription: "Additional options:"; Flags: unchecked

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "FastFlowLM"; ValueData: """{app}\FastFlowLM.exe"" --minimized"; Flags: uninsdeletevalue; Tasks: autostart

[Run]
Filename: "{app}\FastFlowLM.exe"; Description: "Launch FastFlowLM now"; Flags: nowait postinstall skipifsilent

[Code]
var
  ModelPathPage: TInputDirWizardPage;
  PortPage: TInputQueryWizardPage;
  CustomModelPath: string;
  CustomPort: string;

function DirInPath(Path: string; Dir: string): Boolean;
var
  I: Integer;
  Entry: string;
begin
  Result := False;
  Path := Path + ';';

  if (Length(Dir) > 0) and (Dir[Length(Dir)] = '\') then
    Dir := Copy(Dir, 1, Length(Dir) - 1);
  Dir := Uppercase(Dir);

  while Path <> '' do
  begin
    I := Pos(';', Path);
    if I > 0 then
    begin
      Entry := Copy(Path, 1, I - 1);
      Delete(Path, 1, I);
      Entry := Trim(Entry);
      if Entry <> '' then
      begin
        if (Length(Entry) > 0) and (Entry[Length(Entry)] = '\') then
          Entry := Copy(Entry, 1, Length(Entry) - 1);
        if Uppercase(Entry) = Dir then
        begin
          Result := True;
          Exit;
        end;
      end;
    end
    else
      Path := '';
  end;
end;

procedure RemoveDirFromPath(var Path: string; Dir: string);
var
  NewPath: string;
  I: Integer;
  Entry: string;
  CompareEntry: string;
begin
  NewPath := '';
  Path := Path + ';';

  if (Length(Dir) > 0) and (Dir[Length(Dir)] = '\') then
    Dir := Copy(Dir, 1, Length(Dir) - 1);
  Dir := Uppercase(Dir);

  while Path <> '' do
  begin
    I := Pos(';', Path);
    if I > 0 then
    begin
      Entry := Copy(Path, 1, I - 1);
      Delete(Path, 1, I);
      Entry := Trim(Entry);
      if Entry <> '' then
      begin
        CompareEntry := Entry;
        if (Length(CompareEntry) > 0) and (CompareEntry[Length(CompareEntry)] = '\') then
          CompareEntry := Copy(CompareEntry, 1, Length(CompareEntry) - 1);
        if Uppercase(CompareEntry) <> Dir then
        begin
          if NewPath <> '' then
            NewPath := NewPath + ';';
          NewPath := NewPath + Entry;
        end;
      end;
    end
    else
      Path := '';
  end;
  Path := NewPath;
end;

function GetExistingModelPath: string;
var
  ExistingPath: string;
begin
  if RegQueryStringValue(HKEY_CURRENT_USER, 'Environment', 'FLM_MODEL_PATH', ExistingPath) and (Trim(ExistingPath) <> '') then
    Result := ExistingPath
  else if RegQueryStringValue(HKEY_LOCAL_MACHINE, 'SYSTEM\CurrentControlSet\Control\Session Manager\Environment', 'FLM_MODEL_PATH', ExistingPath) and (Trim(ExistingPath) <> '') then
    Result := ExistingPath
  else
    Result := GetEnv('USERPROFILE') + '\.flm';
end;

function GetExistingPort: string;
var
  ExistingPort: string;
begin
  if RegQueryStringValue(HKEY_CURRENT_USER, 'Environment', 'FLM_SERVE_PORT', ExistingPort) and (Trim(ExistingPort) <> '') then
    Result := ExistingPort
  else if RegQueryStringValue(HKEY_LOCAL_MACHINE, 'SYSTEM\CurrentControlSet\Control\Session Manager\Environment', 'FLM_SERVE_PORT', ExistingPort) and (Trim(ExistingPort) <> '') then
    Result := ExistingPort
  else
    Result := '52625';
end;

// Only inspect this installation. Never stop unrelated processes or services.
function OpenInstalledFile(FileName: String; Access, Share, Security, Disposition,
    Flags, Template: LongWord): Integer;
  external 'CreateFileW@kernel32.dll stdcall';
function ReleaseFile(Handle: Integer): Boolean;
  external 'CloseHandle@kernel32.dll stdcall';

function SamePayload(const Path, Expected: String): Boolean;
begin
  Result := False;
  if FileExists(Path) then begin
    try
      Result := CompareText(GetSHA256OfFile(Path), Expected) = 0;
    except
      // An unreadable file must never be treated as a verified match.
      Log('Cannot compare ' + Path + ': ' + GetExceptionMessage);
    end;
  end;
end;

function NeedsCopy(Name, Expected: String): Boolean;
var
  Path: String;
begin
  Path := AddBackslash(ExpandConstant('{app}')) + Name;
  Result := not SamePayload(Path, Expected);
  if not Result then Log('Keeping identical file: ' + Path);
end;

procedure InspectTarget(const Name, Expected: String; Installing: Boolean;
  var Problems: String; var Blocked: Integer);
var
  Path: String;
  Handle, ErrorCode: Integer;
begin
  Path := AddBackslash(ExpandConstant('{app}')) + Name;
  if DirExists(Path) then
    ErrorCode := 267
  else begin
    if not FileExists(Path) then Exit;
    // Always require the two application processes to exit. Other software
    // may keep a shared DLL mapped; matching content requires no write access.
    if Installing and (Name <> 'FastFlowLM.exe') and (Name <> 'flm.exe') then
      if SamePayload(Path, Expected) then Exit;

    // GENERIC_WRITE | DELETE, no sharing, OPEN_EXISTING. No bytes are written.
    Handle := OpenInstalledFile(Path, $40010000, 0, 0, 3, 0, 0);
    if Handle <> -1 then begin
      ReleaseFile(Handle);
      Exit;
    end;
    ErrorCode := DLLGetLastError;
  end;
  Blocked := Blocked + 1;
  Log(Format('Blocked before changes: %s (Windows error %d)', [Path, ErrorCode]));
  if Blocked <= 5 then
    Problems := Problems + #13#10 + Format('%s (Windows error %d)', [Path, ErrorCode]);
end;

function CheckInstallation(Installing: Boolean): Boolean;
var
  Problems: String;
  Blocked: Integer;
begin
  repeat
    Problems := '';
    Blocked := 0;
    #include "stage\preflight.iss"
    Result := Blocked = 0;
    if Result then Exit;
    if Blocked > 5 then
      Problems := Problems + #13#10 + Format('... and %d more.', [Blocked - 5]);
    if SuppressibleMsgBox('FastFlowLM cannot update these files:' + #13#10 +
      Problems + #13#10#13#10 +
      'Exit FastFlowLM from the tray and stop its CLI. Wait for any other program using these files to release them, or check folder permissions. Retry or cancel without changing this installation.',
      mbError, MB_RETRYCANCEL, IDCANCEL) <> IDRETRY then Exit;
  until False;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  if not CheckInstallation(True) then Result := 'FastFlowLM files are in use or not writable.';
end;

function InitializeUninstall(): Boolean;
begin
  Result := CheckInstallation(False);
end;

procedure InitializeWizard;
begin
  ModelPathPage := CreateInputDirPage(wpSelectDir,
    'Model Storage Location', 'Where should FastFlowLM store downloaded models?',
    'Select the folder where FastFlowLM will store downloaded models, then click Next.' + #13#10 + #13#10 +
    'You can also change this anytime inside FastFlowLM Settings.',
    True, '');
  ModelPathPage.Add('Model storage location:');
  ModelPathPage.Values[0] := GetExistingModelPath;

  PortPage := CreateInputQueryPage(ModelPathPage.ID,
    'Server Port Configuration', 'What port should FastFlowLM use for its local API server?',
    'Enter the default port number for the OpenAI / Ollama compatible server (default: 52625).');
  PortPage.Add('Server port:', False);
  PortPage.Values[0] := GetExistingPort;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var
  PortNum: Integer;
begin
  if CurPageID = ModelPathPage.ID then
  begin
    CustomModelPath := Trim(ModelPathPage.Values[0]);
  end
  else if CurPageID = PortPage.ID then
  begin
    CustomPort := Trim(PortPage.Values[0]);
    PortNum := StrToIntDef(CustomPort, -1);
    if (PortNum < 1) or (PortNum > 65535) then
    begin
      MsgBox('Please enter a valid port number between 1 and 65535.', mbError, MB_OK);
      Result := False;
      Exit;
    end;
  end;
  Result := True;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  OldPath: string;
  AppPath: string;
begin
  if CurStep = ssPostInstall then
  begin
    if not RegQueryStringValue(HKEY_LOCAL_MACHINE,
      'SYSTEM\CurrentControlSet\Control\Session Manager\Environment',
      'Path', OldPath)
    then
      OldPath := '';

    AppPath := ExpandConstant('{app}');

    if not DirInPath(OldPath, AppPath) then
    begin
      if OldPath = '' then
        OldPath := AppPath
      else if OldPath[Length(OldPath)] = ';' then
        OldPath := OldPath + AppPath
      else
        OldPath := OldPath + ';' + AppPath;

      RegWriteExpandStringValue(HKEY_LOCAL_MACHINE,
        'SYSTEM\CurrentControlSet\Control\Session Manager\Environment',
        'Path', OldPath);
    end;

    if CustomModelPath = '' then
      CustomModelPath := GetExistingModelPath;
    if CustomPort = '' then
      CustomPort := GetExistingPort;

    // Store FLM_MODEL_PATH per-user (HKCU) so user profile paths resolve cleanly
    RegWriteStringValue(HKEY_CURRENT_USER, 'Environment', 'FLM_MODEL_PATH', CustomModelPath);
    RegWriteStringValue(HKEY_CURRENT_USER, 'Environment', 'FLM_SERVE_PORT', CustomPort);
  end;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  OldPath: string;
  AppPath: string;
begin
  if CurUninstallStep = usPostUninstall then
  begin
    if RegQueryStringValue(HKEY_LOCAL_MACHINE,
      'SYSTEM\CurrentControlSet\Control\Session Manager\Environment',
      'Path', OldPath)
    then
    begin
      AppPath := ExpandConstant('{app}');
      if DirInPath(OldPath, AppPath) then
      begin
        RemoveDirFromPath(OldPath, AppPath);
        RegWriteExpandStringValue(HKEY_LOCAL_MACHINE,
          'SYSTEM\CurrentControlSet\Control\Session Manager\Environment',
          'Path', OldPath);
      end;
    end;

    // Preserve the user's port and model path across reinstallation.
    RegDeleteValue(HKEY_CURRENT_USER,
      'Software\Microsoft\Windows\CurrentVersion\Run',
      'FastFlowLM');
  end;
end;
