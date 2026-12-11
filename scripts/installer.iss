[Setup]
AppId=YT Downloader
AppName=YT Media Downloader Companion
AppVersion=1.3.6
VersionInfoVersion=1.3.6.0
AppPublisher=BlaxDEV
AppPublisherURL=https://github.com/BlaxDEV
DefaultDirName={localappdata}\YT-Downloader
DefaultGroupName=YT-Downloader
OutputBaseFilename=Setup_YT_Downloader-Win-v1.3.6
OutputDir=..\Output
Compression=lzma2
SolidCompression=yes
ArchitecturesInstallIn64BitMode=x64
PrivilegesRequired=lowest
; Replace older uninstall logs that contain recursive deletion of the install directory.
UninstallLogMode=overwrite
SetupIconFile=..\icon.ico
CloseApplications=force
CloseApplicationsFilter=*.exe

[Dirs]
Name: "{userdocs}\YTDownloader"

[Files]
Source: "..\native-host\YTDownloader.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\tools\ffmpeg.exe"; DestDir: "{app}\tools"; Flags: ignoreversion
Source: "..\tools\ffprobe.exe"; DestDir: "{app}\tools"; Flags: ignoreversion
Source: "..\tools\yt-dlp.exe"; DestDir: "{app}\tools"; Flags: ignoreversion

[Icons]
Name: "{group}\YT Media Downloader Server"; Filename: "{app}\YTDownloader.exe"
Name: "{userstartup}\YT Media Downloader Server"; Filename: "{app}\YTDownloader.exe"
Name: "{group}\Uninstall YT Media Downloader"; Filename: "{uninstallexe}"

[Code]
var
  MaintenancePage: TInputOptionWizardPage;
  IsMaintenanceMode: Boolean;

procedure KillProcess(const ExeName: String);
var
  ResultCode: Integer;
begin
  Exec('taskkill', '/F /IM ' + ExeName + ' /T', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

function InitializeSetup(): Boolean;
begin
  // Forcibly terminate any previous running instances of the server before installation begins
  KillProcess('YTDownloader.exe');
  Sleep(500);
  Result := True;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usUninstall then
  begin
    // Forcibly terminate server process before uninstalling files
    KillProcess('YTDownloader.exe');
    Sleep(500);
  end;
end;

function IsAppInstalled: Boolean;
var
  UninstallPath: String;
begin
  Result := RegQueryStringValue(HKLM, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\YT Downloader_is1', 'UninstallString', UninstallPath) or
            RegQueryStringValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\YT Downloader_is1', 'UninstallString', UninstallPath);
end;

function IsBrowserRunning(const ExeName: String): Boolean;
var
  ResultCode: Integer;
begin
  Exec('tasklist', '/FI "IMAGENAME eq ' + ExeName + '" /NH', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Result := (ResultCode = 0);
end;

function CloseAllBrowsers: Boolean;
var
  Browsers: array[0..6] of String;
  I: Integer;
begin
  Browsers[0] := 'YTDownloader.exe';
  Browsers[1] := 'chrome.exe';
  Browsers[2] := 'msedge.exe';
  Browsers[3] := 'firefox.exe';
  Browsers[4] := 'brave.exe';
  Browsers[5] := 'opera.exe';
  Browsers[6] := 'vivaldi.exe';

  for I := 0 to 6 do
    KillProcess(Browsers[I]);

  // Wait for processes to fully close
  Sleep(1500);
  Result := True;
end;

procedure InitializeWizard;
begin
  IsMaintenanceMode := IsAppInstalled();
  
  if IsMaintenanceMode then
  begin
    MaintenancePage := CreateInputOptionPage(wpWelcome,
      'YT Media Downloader Companion Maintenance', 'The Companion Server is already installed on your system.',
      'What would you like to do?', True, False);
      
    MaintenancePage.Add('Repair / Update Companion Server (Reinstall)');
    MaintenancePage.Add('Verify server and start in background (Skip installation)');
    MaintenancePage.Add('Uninstall program completely');
    
    MaintenancePage.SelectedValueIndex := 0;
  end;
end;

function ShouldSkipPage(PageID: Integer): Boolean;
begin
  Result := False;
  if IsMaintenanceMode then
  begin
    if (PageID = wpSelectDir) or (PageID = wpSelectProgramGroup) or (PageID = wpSelectTasks) or (PageID = wpReady) then
      Result := True;
  end;
end;

function PrepInstall(CurPageID: Integer): Boolean;
begin
  Result := True;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var
  ResultCode: Integer;
  UninstallStr: String;
begin
  Result := True;

  if (CurPageID = wpReady) and (not IsMaintenanceMode) then
  begin
    Result := PrepInstall(CurPageID);
    Exit;
  end;

  if (IsMaintenanceMode) and (CurPageID = MaintenancePage.ID) then
  begin
    if MaintenancePage.SelectedValueIndex = 2 then // Uninstall
    begin
      KillProcess('YTDownloader.exe');
      Sleep(500);
      if RegQueryStringValue(HKLM, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\YT Downloader_is1', 'UninstallString', UninstallStr) or
         RegQueryStringValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\YT Downloader_is1', 'UninstallString', UninstallStr) then
      begin
        UninstallStr := RemoveQuotes(UninstallStr);
        Exec(UninstallStr, '/SILENT /VERYSILENT', '', SW_SHOW, ewWaitUntilTerminated, ResultCode);
        MsgBox('Uninstallation completed successfully. The installer will now close.', mbInformation, MB_OK);
        Result := False;
        WizardForm.Close;
      end;
    end
    else if MaintenancePage.SelectedValueIndex = 1 then // Verify & Start
    begin
      Exec(ExpandConstant('{app}\YTDownloader.exe'), '--hidden', '', SW_HIDE, ewNoWait, ResultCode);
      MsgBox('Server verified and started in the background. The installer will now close.', mbInformation, MB_OK);
      Result := False;
      WizardForm.Close;
    end
    else // Repair / Update
    begin
      // Kill old companion before overwriting files
      KillProcess('YTDownloader.exe');
      Sleep(800);
      Result := PrepInstall(wpReady);
    end;
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  ResultCode: Integer;
begin
  if CurStep = ssInstall then
  begin
    // Ensure old process is dead right before file copy begins
    KillProcess('YTDownloader.exe');
    Sleep(500);
  end;

  if CurStep = ssPostInstall then
  begin
    // Auto-launch the new companion server after install/repair
    Exec(ExpandConstant('{app}\YTDownloader.exe'), '', '', SW_HIDE, ewNoWait, ResultCode);
  end;
end;
