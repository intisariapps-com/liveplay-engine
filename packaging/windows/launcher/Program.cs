using System;
using System.Diagnostics;
using System.IO;
using System.IO.Pipes;
using System.Linq;
using System.Net;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace LivePlayOperator
{
    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            bool firstInstance;
            using (new Mutex(true, "Local\\LivePlayOperator", out firstInstance))
            {
                if (!firstInstance)
                {
                    MessageBox.Show("LivePlay sudah berjalan untuk akun Windows ini.", "LivePlay", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return;
                }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new OperatorForm(args.Contains("--smoke")));
            }
        }
    }

    internal sealed class OperatorForm : Form
    {
        private readonly string root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
        private readonly string logs = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), ".liveplay", "logs");
        private readonly string pipeName = @"\\.\pipe\LivePlay-" + Guid.NewGuid().ToString("D");
        private readonly Label status = new Label();
        private readonly Button open = new Button();
        private readonly Button showLogs = new Button();
        private readonly Button stop = new Button();
        private readonly object logLock = new object();
        private readonly CancellationTokenSource startupCancel = new CancellationTokenSource();
        private readonly bool smoke;
        private Process child;
        private Uri dashboard;
        private string logPath = "";
        private bool allowClose;
        private bool stopping;
        private bool smokeFailed;
        private bool stoppedCleanly;

        public OperatorForm(bool smokeMode)
        {
            smoke = smokeMode;
            Text = "LivePlay";
            Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath) ?? System.Drawing.SystemIcons.Application;
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            ClientSize = new System.Drawing.Size(450, 150);

            var layout = new FlowLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(16), FlowDirection = FlowDirection.TopDown, WrapContents = false };
            layout.Controls.Add(new Label { Text = "LivePlay Operator", AutoSize = true, Font = new System.Drawing.Font("Segoe UI", 10, System.Drawing.FontStyle.Bold) });
            status.AutoSize = true;
            status.Text = "Menyiapkan LivePlay…";
            status.Padding = new Padding(0, 8, 0, 12);
            layout.Controls.Add(status);
            var buttons = new FlowLayoutPanel { AutoSize = true, WrapContents = true };
            open.Text = "Buka Dashboard";
            open.AutoSize = true;
            open.Enabled = false;
            showLogs.Text = "Buka folder log";
            showLogs.AutoSize = true;
            stop.Text = "Hentikan LivePlay";
            stop.AutoSize = true;
            buttons.Controls.Add(open);
            buttons.Controls.Add(showLogs);
            buttons.Controls.Add(stop);
            layout.Controls.Add(buttons);
            Controls.Add(layout);

            open.Click += (sender, args) => { if (dashboard != null) Process.Start(dashboard.ToString()); };
            showLogs.Click += (sender, args) => { Directory.CreateDirectory(logs); Process.Start("explorer.exe", "\"" + logs + "\""); };
            stop.Click += async (sender, args) => await StopAndCloseAsync();
            FormClosing += async (sender, args) =>
            {
                if (allowClose) return;
                args.Cancel = true;
                await StopAndCloseAsync();
            };
            Shown += async (sender, args) => await StartServerAsync();
        }

        private async Task StartServerAsync()
        {
            try
            {
                Directory.CreateDirectory(logs);
                logPath = Path.Combine(logs, "operator-" + DateTime.Now.ToString("yyyyMMdd-HHmmss") + ".log");
                RotateLogs();
                string node = Path.Combine(root, "node.exe");
                string cli = Path.Combine(root, "apps", "server", "cli.ts");
                if (!File.Exists(node) || !File.Exists(cli)) throw new FileNotFoundException("Payload Node LivePlay tidak lengkap.");

                var start = new ProcessStartInfo(node);
                start.WorkingDirectory = root;
                start.UseShellExecute = false;
                start.CreateNoWindow = true;
                start.RedirectStandardOutput = true;
                start.RedirectStandardError = true;
                start.Arguments = "\"" + cli + "\" --no-open";
                start.EnvironmentVariables["PORT"] = "3210";
                start.EnvironmentVariables["LIVEPLAY_SHUTDOWN_PIPE"] = pipeName;
                child = new Process { StartInfo = start, EnableRaisingEvents = true };
                child.OutputDataReceived += (sender, args) => { if (args.Data != null) WriteLog(args.Data); };
                child.ErrorDataReceived += (sender, args) => { if (args.Data != null) WriteLog(args.Data); };
                child.Exited += (sender, args) => { if (!IsDisposed && IsHandleCreated) BeginInvoke(new Action(() => SetStatus("Server berhenti (kode " + child.ExitCode + "). Buka log untuk detail."))); };
                if (!child.Start()) throw new InvalidOperationException("Proses server tidak dapat dimulai.");
                child.BeginOutputReadLine();
                child.BeginErrorReadLine();
                SetStatus("Menunggu server siap…");
                dashboard = await WaitForHealthAsync(startupCancel.Token);
                if (dashboard == null) throw new TimeoutException("Server belum siap dalam 45 detik. Port 3210 mungkin sedang dipakai.");
                SetStatus("Siap · Dashboard di " + dashboard.Scheme + "://127.0.0.1:3210");
                if (smoke)
                {
                    await StopAndCloseAsync();
                    return;
                }
                open.Enabled = true;
                Process.Start(dashboard.ToString());
            }
            catch (OperationCanceledException) { }
            catch (Exception ex)
            {
                SetStatus("Gagal memulai LivePlay. Buka log untuk rinciannya.");
                WriteLog("[Launcher] " + ex.Message);
                if (smoke)
                {
                    smokeFailed = true;
                    BeginInvoke(new Action(async () => await StopAndCloseAsync()));
                    return;
                }
                MessageBox.Show(this, "LivePlay gagal dimulai.\n\n" + ex.Message + "\n\nLog: " + logPath, "LivePlay", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private async Task<Uri> WaitForHealthAsync(CancellationToken cancellationToken)
        {
            DateTime until = DateTime.UtcNow.AddSeconds(45);
            while (DateTime.UtcNow < until)
            {
                cancellationToken.ThrowIfCancellationRequested();
                if (child == null || child.HasExited) return null;
                if (await CheckHealthAsync("http")) return new Uri("http://127.0.0.1:3210/dashboard");
                if (await CheckHealthAsync("https")) return new Uri("https://127.0.0.1:3210/dashboard");
                await Task.Delay(400);
            }
            return null;
        }

        private static async Task<bool> CheckHealthAsync(string scheme)
        {
            try
            {
                var request = (HttpWebRequest)WebRequest.Create(scheme + "://127.0.0.1:3210/health");
                request.Timeout = 1000;
                if (scheme == "https")
                    request.ServerCertificateValidationCallback = (sender, certificate, chain, errors) =>
                    {
                        var localRequest = sender as HttpWebRequest;
                        return localRequest != null && (localRequest.RequestUri.Host == "127.0.0.1" || localRequest.RequestUri.Host == "localhost");
                    };
                using (var response = (HttpWebResponse)await request.GetResponseAsync()) return response.StatusCode == HttpStatusCode.OK;
            }
            catch { return false; }
        }

        private void WriteLog(string line)
        {
            try
            {
                lock (logLock)
                {
                    if (logPath.Length == 0) return;
                    File.AppendAllText(logPath, "[" + DateTime.Now.ToString("HH:mm:ss") + "] " + line + Environment.NewLine, Encoding.UTF8);
                    if (new FileInfo(logPath).Length > 2000000) File.WriteAllText(logPath, "[Launcher] Log dipangkas karena melewati 2 MB." + Environment.NewLine);
                }
            }
            catch { }
        }

        private void RotateLogs()
        {
            foreach (var old in new DirectoryInfo(logs).GetFiles("operator-*.log").OrderByDescending(file => file.LastWriteTimeUtc).Skip(4))
                try { old.Delete(); } catch { }
        }

        private void SetStatus(string text)
        {
            if (InvokeRequired) { BeginInvoke(new Action(() => SetStatus(text))); return; }
            status.Text = text;
        }

        private async Task StopAndCloseAsync()
        {
            if (stopping) return;
            stopping = true;
            startupCancel.Cancel();
            stop.Enabled = false;
            if (child != null && !child.HasExited)
            {
                SetStatus("Menghentikan server dengan tertib…");
                try
                {
                    using (var pipe = new NamedPipeClientStream(".", pipeName.Substring(@"\\.\pipe\".Length), PipeDirection.Out))
                    {
                        pipe.Connect(2000);
                        byte[] command = Encoding.UTF8.GetBytes("shutdown\n");
                        pipe.Write(command, 0, command.Length);
                        pipe.Flush();
                    }
                    if (!await Task.Run(() => child.WaitForExit(10000))) throw new TimeoutException("Server tidak berhenti dalam batas waktu.");
                    stoppedCleanly = true;
                }
                catch
                {
                    KillChildTree();
                    WriteLog("[Launcher] Shutdown pipe gagal; server dihentikan sebagai fallback.");
                }
            }
            if (smoke) Environment.ExitCode = stoppedCleanly && !smokeFailed ? 0 : 1;
            allowClose = true;
            Close();
        }

        private void KillChildTree()
        {
            if (child == null || child.HasExited) return;
            try
            {
                var start = new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "taskkill.exe"), "/PID " + child.Id + " /T /F");
                start.UseShellExecute = false;
                start.CreateNoWindow = true;
                using (var killer = Process.Start(start)) if (killer != null) killer.WaitForExit(5000);
            }
            catch { }
            try
            {
                if (!child.HasExited) child.Kill();
                child.WaitForExit();
            }
            catch { }
        }
    }
}
