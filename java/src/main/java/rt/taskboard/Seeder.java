package rt.taskboard;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Random;

/**
 * TaskBoard - Java Data Seeder
 * Populates the TaskBoard API with realistic fake tasks via HTTP POST.
 *
 * Usage: java -jar seeder.jar [http://localhost:8000]
 */
public class Seeder {

    static final List<String> TITLES = List.of(
        "Configure OSPF routing on core switches",
        "Set up VLAN segmentation for DMZ",
        "Deploy SSH hardening on Debian servers",
        "Write DNS zone file for domain booktic.info",
        "Configure DHCP failover between two servers",
        "Implement ACL rules on Cisco router",
        "Set up Samba file sharing on Fedora",
        "Document IP addressing plan for SAE 2.4",
        "Configure NAT overload on border router",
        "Test RIP vs OSPF convergence time",
        "Install and configure Webmin on Linux VM",
        "Create VirtualBox internal network topology",
        "Write Python script for subnet calculator",
        "Configure IIS virtual hosting on Windows Server",
        "Set up FTP server with user isolation",
        "Implement port-security with sticky MAC",
        "Document DHCP snooping configuration",
        "Configure SSHv2 with RSA key authentication",
        "Build PHP dashboard for network stats",
        "Test ICMP filtering with iptables rules"
    );

    static final List<String> DESCRIPTIONS = List.of(
        "Follow the lab guide and verify with show commands.",
        "Document every step with screenshots for the portfolio.",
        "Test in VirtualBox before applying to production.",
        "Refer to RFC documentation for correct syntax.",
        "Validate with Wireshark capture after configuration.",
        "Submit the compte rendu to the professor by Friday.",
        "Cross-check with the addressing plan from SAE 2.1.",
        "Use Packet Tracer to simulate before real hardware."
    );

    static final List<String> CATEGORIES = List.of(
        "Réseau", "Sécurité", "Systèmes", "Programmation", "Documentation", "SAÉ"
    );

    static final List<String> STATUSES  = List.of("todo", "todo", "inprogress", "done");
    static final List<String> PRIORITIES = List.of("low", "medium", "medium", "high");

    static final Random RND = new Random();

    public static void main(String[] args) throws Exception {
        String base = args.length > 0 ? args[0] : "http://localhost:8000";
        System.out.println("[*] TaskBoard Seeder — target: " + base);
        System.out.println("[*] Inserting " + TITLES.size() + " tasks...\n");

        int ok = 0, fail = 0;
        for (String title : TITLES) {
            String body = buildJson(
                title,
                DESCRIPTIONS.get(RND.nextInt(DESCRIPTIONS.size())),
                STATUSES.get(RND.nextInt(STATUSES.size())),
                PRIORITIES.get(RND.nextInt(PRIORITIES.size())),
                CATEGORIES.get(RND.nextInt(CATEGORIES.size()))
            );

            int status = post(base + "/api/tasks", body);
            if (status == 201) {
                System.out.printf("  [+] Created: %s%n", title);
                ok++;
            } else {
                System.out.printf("  [!] Failed (%d): %s%n", status, title);
                fail++;
            }
            Thread.sleep(50);
        }

        System.out.printf("%n[✔] Done — %d created, %d failed.%n", ok, fail);
    }

    static String buildJson(String title, String desc, String status,
                             String priority, String category) {
        return String.format(
            "{\"title\":\"%s\",\"description\":\"%s\",\"status\":\"%s\"," +
            "\"priority\":\"%s\",\"category\":\"%s\"}",
            escape(title), escape(desc), status, priority, category
        );
    }

    static String escape(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    static int post(String url, String body) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
        conn.setRequestMethod("POST");
        conn.setDoOutput(true);
        conn.setRequestProperty("Content-Type", "application/json");
        conn.setConnectTimeout(3000);
        conn.setReadTimeout(3000);

        try (OutputStream os = conn.getOutputStream()) {
            os.write(body.getBytes(StandardCharsets.UTF_8));
        }

        int code = conn.getResponseCode();
        conn.disconnect();
        return code;
    }
}
