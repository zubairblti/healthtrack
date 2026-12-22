# Reminder Worker Setup

`npm run reminders:process` performs one transactional due-reminder pass against the configured HealthTrack database. It finds enabled reminders whose `nextDueAt` has arrived, atomically claims each occurrence, creates a private in-app notification, and advances daily/weekly recurrence. One-time reminders are disabled after delivery.

The command is intentionally one-shot. On Windows production, schedule it with an administrator-approved Task Scheduler job or invoke it from an approved hosting scheduler. Do not assume a worker is continuously running unless the scheduler itself has been verified.

For an approved Windows Task Scheduler action, use `powershell.exe -ExecutionPolicy Bypass -File C:\xampp\htdocs\healthtrack\scripts\process-reminders.ps1` with the project directory as the working directory. The repository provides the command script but does not install or modify Task Scheduler.

## Explicit Task Scheduler registration (not run by the project)

Run PowerShell as Administrator only after approving system-wide scheduling. This creates a least-privilege task under the built-in `SYSTEM` account, runs every 15 minutes, starts in the project directory, and relies on the worker's transactional duplicate protection:

```powershell
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File C:\xampp\htdocs\healthtrack\scripts\process-reminders.ps1" -WorkingDirectory "C:\xampp\htdocs\healthtrack"
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 15) -RepetitionDuration (New-TimeSpan -Days 3650)
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Limited
Register-ScheduledTask -TaskName "HealthTrack Reminders" -Action $action -Trigger $trigger -Principal $principal -Description "HealthTrack one-shot reminder delivery worker"
```

Verify the registered action, working directory, cadence and identity before running it:

```powershell
Get-ScheduledTask -TaskName "HealthTrack Reminders" | Select-Object TaskName,State,Principal,Actions,Triggers
Get-ScheduledTaskInfo -TaskName "HealthTrack Reminders"
Start-ScheduledTask -TaskName "HealthTrack Reminders"
Start-Sleep -Seconds 10
Get-ScheduledTaskInfo -TaskName "HealthTrack Reminders"
```

To remove an already approved task:

```powershell
Stop-ScheduledTask -TaskName "HealthTrack Reminders" -ErrorAction SilentlyContinue
Unregister-ScheduledTask -TaskName "HealthTrack Reminders" -Confirm:$false
```

Do not run registration commands without explicit user approval. Task Scheduler history and `LastTaskResult` show task invocation status; worker output is not persisted by Task Scheduler itself, so an approved deployment should redirect output to a protected log or use centralized monitoring with medical content excluded.

The worker command logs failures per reminder and leaves failed deliveries retryable. Do not register this task unless installation is explicitly authorized.

The command uses `DATABASE_URL` and the same XAMPP MariaDB port 3306 configuration as the application. It does not send email, SMS or push notifications and does not expose medical details in notification previews.
