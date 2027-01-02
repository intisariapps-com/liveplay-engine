using System;
using System.Diagnostics;
using System.IO;
using System.IO.Pipes;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using Microsoft.Win32;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace LivePlayOperator
{
    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            bool smokeMode = args.Contains("--smoke");
            bool firstInstance;
            string mutexName = smokeMode ? "Local\\LivePlayOperatorSmoke-" + Process.GetCurrentProcess().Id : "Local\\LivePlayOperator";
            using (new Mutex(true, mutexName, out firstInstance))
            {
                if (!firstInstance)
                {
                    MessageBox.Show("LivePlay sudah berjalan untuk akun Windows ini.", "LivePlay", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return;
                }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new OperatorForm(smokeMode));
            }
        }
    }

    internal sealed class OperatorForm : Form
    {
        private readonly string root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
        private readonly string userData = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), ".liveplay");
        private readonly string logs;
        private readonly string pipeName = @"\\.\pipe\LivePlay-" + Guid.NewGuid().ToString("D");
        private readonly WebView2 browser = new WebView2 { Dock = DockStyle.Fill, Visible = false };
        private readonly Panel startup = new Panel { Dock = DockStyle.Fill, BackColor = System.Drawing.Color.FromArgb(14, 18, 35) };
        private readonly ProgressBar loading = new ProgressBar { Style = ProgressBarStyle.Marquee, MarqueeAnimationSpeed = 24, ForeColor = System.Drawing.Color.FromArgb(5, 224, 252), Height = 12, Width = 420, AccessibleName = "Memuat LivePlay", AccessibleDescription = "Indikator proses startup LivePlay" };
        private readonly int serverPort;
        private readonly Label status = new Label();
        private readonly Label detail = new Label();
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
            serverPort = smoke ? GetAvailableSmokePort() : 3210;
            logs = Path.Combine(userData, "logs");
            Text = "LivePlay";
            Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath) ?? System.Drawing.SystemIcons.Application;
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.Sizable;
            MinimumSize = new System.Drawing.Size(960, 640);
            ClientSize = new System.Drawing.Size(1280, 840);
            if (smoke)
            {
                ShowInTaskbar = false;
                WindowState = FormWindowState.Minimized;
            }

            status.AutoSize = true;
            status.Font = new System.Drawing.Font("Segoe UI", 18, System.Drawing.FontStyle.Bold);
            status.Text = "Menyiapkan LivePlay";
            status.ForeColor = System.Drawing.Color.FromArgb(254, 254, 254);
            detail.AutoSize = true;
            detail.MaximumSize = new System.Drawing.Size(760, 0);
            detail.Text = "Memeriksa komponen aplikasi…";
            detail.ForeColor = System.Drawing.Color.FromArgb(159, 177, 202);
            showLogs.Text = "Buka folder log";
            showLogs.Size = new System.Drawing.Size(142, 38);
            showLogs.FlatStyle = FlatStyle.Flat;
            showLogs.FlatAppearance.BorderColor = System.Drawing.Color.FromArgb(40, 148, 201);
            showLogs.BackColor = System.Drawing.Color.FromArgb(24, 39, 61);
            showLogs.ForeColor = System.Drawing.Color.FromArgb(254, 254, 254);
            showLogs.UseVisualStyleBackColor = false;
            stop.Text = "Tutup LivePlay";
            stop.Size = new System.Drawing.Size(142, 38);
            stop.FlatStyle = FlatStyle.Flat;
            stop.FlatAppearance.BorderSize = 0;
            stop.BackColor = System.Drawing.Color.FromArgb(5, 224, 252);
            stop.ForeColor = System.Drawing.Color.FromArgb(14, 18, 35);
            stop.Font = new System.Drawing.Font("Segoe UI", 9, System.Drawing.FontStyle.Bold);
            stop.UseVisualStyleBackColor = false;

            var brand = new FlowLayoutPanel { AutoSize = true, WrapContents = false, FlowDirection = FlowDirection.LeftToRight, Margin = new Padding(0, 0, 0, 18), Anchor = AnchorStyles.None, BackColor = System.Drawing.Color.FromArgb(22, 28, 48), Padding = new Padding(16, 12, 16, 12) };
            var brandIcon = new PictureBox { Size = new System.Drawing.Size(38, 38), SizeMode = PictureBoxSizeMode.Zoom, Image = (Icon ?? System.Drawing.SystemIcons.Application).ToBitmap(), Margin = new Padding(0, 0, 12, 0), AccessibleName = "Ikon LivePlay" };
            var liveWord = new Label { Text = "Live", AutoSize = true, Font = new System.Drawing.Font("Segoe UI", 21, System.Drawing.FontStyle.Bold), ForeColor = System.Drawing.Color.FromArgb(254, 254, 254), Margin = new Padding(0, 2, 0, 0) };
            var playWord = new Label { Text = "Play", AutoSize = true, Font = liveWord.Font, ForeColor = System.Drawing.Color.FromArgb(8, 227, 251), Margin = new Padding(0, 2, 0, 0) };
            brand.Controls.Add(brandIcon);
            brand.Controls.Add(liveWord);
            brand.Controls.Add(playWord);

            var center = new TableLayoutPanel { AutoSize = true, AutoSizeMode = AutoSizeMode.GrowAndShrink, ColumnCount = 1, RowCount = 5, BackColor = System.Drawing.Color.FromArgb(22, 28, 48), Padding = new Padding(28) };
            center.Controls.Add(brand, 0, 0);
            center.Controls.Add(status, 0, 1);
            center.Controls.Add(loading, 0, 2);
            loading.Margin = new Padding(0, 18, 0, 14);
            center.Controls.Add(detail, 0, 3);
            var buttons = new FlowLayoutPanel { AutoSize = true, WrapContents = false, Margin = new Padding(0, 22, 0, 0) };
            buttons.Controls.Add(showLogs);
            buttons.Controls.Add(stop);
            center.Controls.Add(buttons, 0, 4);
            var centerHost = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 1, BackColor = startup.BackColor, Padding = new Padding(28) };
            centerHost.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            centerHost.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            center.Anchor = AnchorStyles.None;
            centerHost.Controls.Add(center, 0, 0);
            startup.Controls.Add(centerHost);
            Controls.Add(browser);
            Controls.Add(startup);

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

                SetStatus("Menyiapkan Dashboard");
                SetDetail("Memastikan WebView2 tersedia…");
                if (!IsWebView2RuntimeInstalled())
                    throw new InvalidOperationException("Microsoft WebView2 Runtime belum tersedia. Jalankan Setup dengan koneksi internet agar Runtime dapat disiapkan, lalu buka LivePlay lagi.");
                try
                {
                    var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(userData, "webview2"));
                    await browser.EnsureCoreWebView2Async(environment);
                }
                catch (Exception ex) { throw new InvalidOperationException("Runtime WebView2 gagal dibuka. Buka log untuk detail teknis atau jalankan kembali Setup.", ex); }
                browser.CoreWebView2.NewWindowRequested += (sender, args) =>
                {
                    args.Handled = true;
                    if (Uri.TryCreate(args.Uri, UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
                        Process.Start(new ProcessStartInfo(uri.ToString()) { UseShellExecute = true });
                };

                SetDetail("Memeriksa port layanan LivePlay…");
                if (await CheckHealthAsync("http", serverPort) || await CheckHealthAsync("https", serverPort))
                    throw new InvalidOperationException("Sudah ada server yang merespons health pada port " + serverPort + ". Launcher tidak mengambil alih server itu; tutup instance sebelumnya lalu buka aplikasi ini lagi.");
                if (await IsPortOpenAsync(serverPort))
                    throw new InvalidOperationException("Port " + serverPort + " sedang digunakan aplikasi lain. Tutup aplikasi yang memakai port itu, lalu coba lagi. LivePlay tidak menghentikan proses lain.");

                string runtimeDir = Directory.Exists(Path.Combine(root, "runtime")) ? Path.Combine(root, "runtime") : root;
                string node = Path.Combine(runtimeDir, "node.exe");
                string bundledServer = Path.Combine(runtimeDir, "server.mjs");
                string cli = File.Exists(bundledServer) ? bundledServer : Path.Combine(runtimeDir, "apps", "server", "cli.ts");
                if (!File.Exists(node) || !File.Exists(cli)) throw new FileNotFoundException("Payload Node LivePlay tidak lengkap.");

                var start = new ProcessStartInfo(node);
                start.WorkingDirectory = runtimeDir;
                start.UseShellExecute = false;
                start.CreateNoWindow = true;
                start.RedirectStandardOutput = true;
                start.RedirectStandardError = true;
                start.Arguments = "\"" + cli + "\" --no-open";
                start.EnvironmentVariables["PORT"] = serverPort.ToString();
                start.EnvironmentVariables["LIVEPLAY_SHUTDOWN_PIPE"] = pipeName;
                child = new Process { StartInfo = start, EnableRaisingEvents = true };
                child.OutputDataReceived += (sender, args) => { if (args.Data != null) WriteLog(args.Data); };
                child.ErrorDataReceived += (sender, args) => { if (args.Data != null) WriteLog(args.Data); };
                child.Exited += (sender, args) =>
                {
                    if (stopping || IsDisposed || !IsHandleCreated) return;
                    BeginInvoke(new Action(() => ShowFailure("Server berhenti", "Server LivePlay sudah berhenti. Buka log untuk rincian.")));
                };
                if (!child.Start()) throw new InvalidOperationException("Proses server tidak dapat dimulai.");
                child.BeginOutputReadLine();
                child.BeginErrorReadLine();
                SetStatus("Menyalakan LivePlay");
                SetDetail("Menunggu layanan lokal siap…");
                dashboard = await WaitForHealthAsync(startupCancel.Token);
                if (dashboard == null)
                {
                    if (child.HasExited) throw new InvalidOperationException("Proses server berhenti sebelum siap. Buka log untuk melihat penyebabnya.");
                    if (await IsPortOpenAsync(serverPort)) throw new InvalidOperationException("Port " + serverPort + " terambil saat LivePlay mulai. Tutup proses lain dan coba lagi.");
                    throw new TimeoutException("Server LivePlay belum siap dalam 45 detik. Buka log untuk memeriksa tahap terakhir.");
                }

                SetDetail("Membuka Dashboard di jendela LivePlay…");
                var navigation = new TaskCompletionSource<bool>();
                EventHandler<CoreWebView2NavigationCompletedEventArgs> completed = null;
                completed = (sender, args) =>
                {
                    browser.CoreWebView2.NavigationCompleted -= completed;
                    navigation.TrySetResult(args.IsSuccess);
                };
                browser.CoreWebView2.NavigationCompleted += completed;
                browser.Source = dashboard;
                var navigationResult = await Task.WhenAny(navigation.Task, Task.Delay(15000));
                if (navigationResult != navigation.Task || !navigation.Task.Result)
                    throw new TimeoutException("WebView2 tidak berhasil memuat Dashboard lokal dalam 15 detik. Buka log dan periksa alamat lokal.");
                var pageTitle = await browser.CoreWebView2.ExecuteScriptAsync("document.title");
                if (!pageTitle.Contains("LivePlay")) throw new InvalidOperationException("Alamat lokal terbuka tetapi halaman Dashboard LivePlay tidak ditemukan.");
                if (smoke)
                {
                    await StopAndCloseAsync();
                    return;
                }
                SetStatus("LivePlay siap");
                SetDetail("Dashboard berjalan di jendela ini. Menutup jendela akan menghentikan server dengan tertib.");
                loading.Visible = false;
                browser.Visible = true;
                startup.Visible = false;
            }
            catch (OperationCanceledException) { }
            catch (Exception ex)
            {
                WriteLog("[Launcher] " + ex.GetType().Name + ": " + ex.Message);
                if (ex.InnerException != null)
                    WriteLog("[Launcher] Rincian runtime: " + ex.InnerException.GetType().Name + " (0x" + ex.InnerException.HResult.ToString("X8") + "): " + ex.InnerException.Message);
                if (smoke)
                {
                    smokeFailed = true;
                    BeginInvoke(new Action(async () => await StopAndCloseAsync()));
                    return;
                }
                ShowFailure("LivePlay belum dapat dibuka", ex.Message + Environment.NewLine + "Log: " + logPath);
            }
        }

        private static async Task<bool> IsPortOpenAsync(int port)
        {
            using (var client = new TcpClient())
            {
                try
                {
                    Task connect = client.ConnectAsync("127.0.0.1", port);
                    if (await Task.WhenAny(connect, Task.Delay(350)) != connect) return false;
                    await connect;
                    return client.Connected;
                }
                catch { return false; }
            }
        }

        private static int GetAvailableSmokePort()
        {
            var listener = new TcpListener(IPAddress.Loopback, 0);
            try
            {
                listener.Start();
                return ((IPEndPoint)listener.LocalEndpoint).Port;
            }
            finally { listener.Stop(); }
        }

        private static bool IsWebView2RuntimeInstalled()
        {
            const string product = "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
            using (var machine = Registry.LocalMachine.OpenSubKey(@"SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\" + product))
                if (machine != null && !String.IsNullOrWhiteSpace(Convert.ToString(machine.GetValue("pv")))) return true;
            using (var user = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\EdgeUpdate\Clients\" + product))
                return user != null && !String.IsNullOrWhiteSpace(Convert.ToString(user.GetValue("pv")));
        }

        private async Task<Uri> WaitForHealthAsync(CancellationToken cancellationToken)
        {
            DateTime until = DateTime.UtcNow.AddSeconds(45);
            while (DateTime.UtcNow < until)
            {
                cancellationToken.ThrowIfCancellationRequested();
                if (child == null || child.HasExited) return null;
                if (await CheckHealthAsync("http", serverPort)) return new Uri("http://127.0.0.1:" + serverPort + "/dashboard");
                if (await CheckHealthAsync("https", serverPort)) return new Uri("https://127.0.0.1:" + serverPort + "/dashboard");
                await Task.Delay(400);
            }
            return null;
        }

        private static async Task<bool> CheckHealthAsync(string scheme, int port)
        {
            try
            {
                var request = (HttpWebRequest)WebRequest.Create(scheme + "://127.0.0.1:" + port + "/health");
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

        private void SetDetail(string text)
        {
            if (InvokeRequired) { BeginInvoke(new Action(() => SetDetail(text))); return; }
            detail.Text = text;
        }

        private void ShowFailure(string title, string message)
        {
            if (InvokeRequired) { BeginInvoke(new Action(() => ShowFailure(title, message))); return; }
            loading.Visible = false;
            browser.Visible = false;
            startup.Visible = true;
            status.Text = title;
            detail.Text = message;
        }

        private async Task StopAndCloseAsync()
        {
            if (stopping) return;
            stopping = true;
            startupCancel.Cancel();
            stop.Enabled = false;
            if (child != null && !child.HasExited)
            {
                SetStatus("Menghentikan LivePlay…");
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
