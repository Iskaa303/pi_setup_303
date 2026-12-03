{
  description = "My pi extensions, each built as a hermetic nix package, plus a Home Manager module to install them";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    pi-flake.url = "github:ChauDucToan/pi-flake";
    pi-flake.inputs.nixpkgs.follows = "nixpkgs";
  };

  outputs =
    { self, nixpkgs, pi-flake }:
    let
      lib = nixpkgs.lib;
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];
      forAllSystems = f: lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});

      # pi, pinned. Upstream publishes one prebuilt tarball per system; these
      # hashes are from those releases and never move on their own.
      piVersion = "1.7.0";
      piAssets = {
        "x86_64-linux" = {
          platform = "linux-x64";
          hash = "sha256-QvftZ+g/cn/lHdJ0bVDcRcfReEFZqVGClqKCQCrGj0o=";
        };
        "aarch64-linux" = {
          platform = "linux-arm64";
          hash = "sha256-zSCc/JD7lPtLAMzXhajWSkoVT5JOUviP6+ts821cmiQ=";
        };
        "x86_64-darwin" = {
          platform = "darwin-x64";
          hash = "sha256-Qn0D7SDRTd7dvmEPVsx6ST9YgPWADg7K4XQoSgqcRpE=";
        };
        "aarch64-darwin" = {
          platform = "darwin-arm64";
          hash = "sha256-/5WprhYKVbsEF7NQMahsP6UrOSFpmfulQLU1aPLvxus=";
        };
      };

      # A pi package is a directory with package.json + pi resources. npm ci runs
      # in buildNpmPackage's dependency phase (its own fixed-output derivation, so
      # the registry is reachable without leaving the sandbox), and the result is
      # flattened to $out because that is what `pi install <path>` loads.
      #
      # `lock` points at a package-lock.json kept in nix/locks/ so vendored sources
      # stay untouched; `postBuild` runs after `pi install` of the repo root for
      # packages that need their own build step.
      mkPiExtension =
        pkgs:
        {
          name,
          src,
          version ? "0.0.0",
          lock ? null,
          depsHash ? null,
          build ? null,
          prune ? true,
          dropDeps ? [ ],
          patch ? "",
        }:
        let
          # buildNpmPackage installs into $out/lib/node_modules/<name>; `pi
          # install <path>` wants the package files at the root, so the final
          # output is a plain copy of that tree. Packages with no dependencies
          # skip npm entirely.
          deps =
            if lock == null then
              null
            else
              pkgs.buildNpmPackage {
                pname = "pi-extension-${name}-deps";
                inherit version src;
                # `build` runs while devDependencies are still installed.
                dontNpmBuild = build == null;
                npmBuildScript = lib.optionalString (build != null) build;
                # npm pack --dry-run in the install hook would run `prepack`,
                # which these packages cannot run (their tarballs ship no
                # scripts/ directory).
                npmFlags = [ "--ignore-scripts" ];
                # npm prune trips over some lockfiles; these packages have no
                # dev deps to strip anyway.
                dontNpmPrune = !prune;
                postPatch = ''
                  rm -f pnpm-lock.yaml yarn.lock
                  cp ${lock} package-lock.json
                '';
                npmDepsFetcherVersion = 2;
                dontFixup = true;
                npmDepsHash = if depsHash == null then lib.fakeHash else depsHash;
              };
          # npmInstallHook names the install directory after package.json's
          # `name` field, which is scoped for the rpiv packages.
          packageName = (builtins.fromJSON (builtins.readFile (src + "/package.json"))).name;
          source = if deps == null then src else "${deps}/lib/node_modules/${packageName}";
          # pi refuses to load a package that declares pi's own modules as
          # regular dependencies ("duplicate runtime modules"). Move them to
          # peerDependencies and drop the copies from node_modules.
          fixPeerDeps = ''
            package="$out/package.json"
            if [ -f "$package" ]; then
              node --input-type=module -e '
                import { readFileSync, writeFileSync } from "node:fs";
                const file = process.argv[1];
                const host = /^(typebox|@earendil-works\/|pi-)/;
                const pkg = JSON.parse(readFileSync(file, "utf8"));
                const dependencies = pkg.dependencies ?? {};
                const peers = pkg.peerDependencies ?? {};
                let moved = 0;
                for (const [name] of Object.entries(dependencies)) {
                  if (!host.test(name)) continue;
                  delete dependencies[name];
                  peers[name] = "*";
                  moved++;
                }
                if (!moved) process.exit(0);
                pkg.dependencies = dependencies;
                pkg.peerDependencies = peers;
                writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
              ' "$package"
              for name in $(node -e 'const p=require("'"$package"'");console.log(Object.keys(p.peerDependencies??{}).join(" "))'); do
                rm -rf "$out/node_modules/$name"
              done
            fi
            # Dependencies this repo supplies itself, so a second copy must not
            # ship inside the package.
            for name in ${lib.concatStringsSep " " dropDeps}; do
              rm -rf "$out/node_modules/$name"
            done
          '';
        in
        pkgs.runCommand "pi-extension-${name}-${version}" {
          inherit source;
          nativeBuildInputs = [ pkgs.nodejs ];
        } ''
          mkdir -p $out
          cp -a "$source/." $out/
          chmod -R u+w $out
          ${fixPeerDeps}
          ${patch}
        '';

      # Every extension in this repo, as a nix package.
      extensionSpecs = {
        ketch-web-access = {
          src = ./extensions/ketch-web-access;
        };
        ponytail = {
          src = ./vendor/ponytail;
          version = "5.3.3";
        };
        anti-slop = {
          src = ./vendor/anti-slop;
          version = "4.0.1";
        };
        pi-subagents = {
          src = ./vendor/pi-subagents;
          version = "0.90.0";
          lock = ./nix/locks/pi-subagents.json;
          depsHash = "sha256-wCYHzIyF8iNB0ZqCidsV1QyzV5zVXuDjTvFmYrmBNTc=";
        };
        # Replaces pi-blackhole: billion-context compresses through a local proxy
        # it boots itself, so it is a drop-in only while that proxy is healthy.
        billion-context = {
          src = ./vendor/billion-context;
          version = "0.1.218";
          lock = ./nix/locks/billion-context.json;
          depsHash = "sha256-OafBmYk/onSjv7okImOVXr97apdZOFxCAe7j4+A4bHw=";
          # Its inline engine logs through a logger that writes to stderr, and
          # the TUI owns that tty: raw timestamped lines land on top of the
          # interface. Keep stderr whenever it is a pipe or file (so
          # `pi 2>&1`, `-p` and scripts still see the diagnostics) and stay off
          # it when it is a terminal. The log file keeps every line either way.
          # 0.1.218 ships one copy of the logger per adapter bundle (16 files),
          # so patch every copy and fail the build if one is left behind.
          patch = ''
            for f in $(grep -rl 'if(!stderrDead&&!stderrMuted){' $out/dist); do
              substituteInPlace "$f" \
                --replace-fail 'if(!stderrDead&&!stderrMuted){' \
                'if(!stderrDead&&!stderrMuted&&!process.stderr.isTTY){'
            done
            left=$(grep -rl 'if(!stderrDead&&!stderrMuted){' $out/dist || true)
            if [ -n "$left" ]; then
              echo "billion-context: logger guard left unpatched in: $left" >&2
              exit 1
            fi
          '';
        };
        rpiv-ask-user-question = {
          src = ./vendor/rpiv-mono/packages/rpiv-ask-user-question;
          version = "2.16.0";
          lock = ./nix/locks/rpiv-ask-user-question.json;
          depsHash = "sha256-STg0tIhie4bLP9kZ6rAVcMh0L3dlnrdZ2IP2zEtvSuA=";
        };
        rpiv-todo = {
          src = ./vendor/rpiv-mono/packages/rpiv-todo;
          version = "2.16.0";
          lock = ./nix/locks/rpiv-todo.json;
          depsHash = "sha256-ra2ZsC9z/+V/C+vbl7giTdLB5d74Bwv7Zeth/FpIoDg=";
        };
        pi-notify = {
          src = ./vendor/pi-notify;
          version = "0.2.11";
          lock = ./nix/locks/pi-notify.json;
          depsHash = "sha256-neDySBkeTOsPfZEH3pdIQ5WdrB80wDrVQqGl1NppYQQ=";
          prune = false;
        };
        pi-statusline = {
          src = ./vendor/pi-statusline;
          version = "0.51.6";
          lock = ./nix/locks/pi-statusline.json;
          depsHash = "sha256-BD7SBL2DQMj3FhDuqNknMUTp8L+8gW86UrmIm9pwqtw=";
          prune = false;
        };
        decider = {
          src = ./extensions/decider;
          version = "0.1.0";
        };
        attention-notify = {
          src = ./extensions/attention-notify;
          version = "0.1.0";
        };
        tui = {
          src = ./extensions/tui;
          version = "0.1.0";
        };
        rea-mcp = {
          src = ./extensions/rea-mcp;
          version = "0.1.0";
        };
        playwright-mcp = {
          src = ./extensions/playwright-mcp;
          version = "0.1.0";
        };
        pi-fff = {
          src = ./vendor/pi-fff;
          version = "0.11.0";
          lock = ./nix/locks/pi-fff.json;
          depsHash = "sha256-OJqIO+m6QMA4eHpAtvgJPXDpcRa6M8nTC4N7HO+Xq1g=";
        };
        pi-simplify = {
          src = ./vendor/pi-simplify;
          version = "0.2.3";
          lock = ./nix/locks/pi-simplify.json;
          depsHash = "sha256-SK20HkoG2YZj5mwgA8JV/YopZgWyFUqPo5l/Ce0pGFU=";
        };
        plannotator-pi-extension = {
          src = ./vendor/plannotator-pi-extension;
          version = "0.29.8";
          lock = ./nix/locks/plannotator-pi-extension.json;
          depsHash = "sha256-hpVwy9b4lcKVDH6U0A3polo21dtaAroGU0IVkUI8eEU=";
        };
        # Not loaded in the main session on purpose: their tools would sit in
        # every system prompt. The doc-writer and code-checker agents load them
        # through subagentOnlyExtensions (see nix/agents/*.md).
        openwiki = {
          src = ./vendor/openwiki;
          version = "0.9.0";
          lock = ./nix/locks/openwiki.json;
          depsHash = "sha256-9ly/G9QNULq8bSr2sNCxZXBACupqoWNXRs8PB8tEsHY=";
        };
        pi-lens = {
          src = ./vendor/pi-lens;
          version = "4.5.3";
          lock = ./nix/locks/pi-lens.json;
          depsHash = "sha256-ietANp/LyL6Fnj+F92X9vF0SzZ6YdHC5SSVdS1l7a/g=";
        };
        virtual-display = {
          src = ./extensions/virtual-display;
          version = "0.1.0";
        };
        session-cost = {
          src = ./extensions/session-cost;
          version = "0.1.0";
        };
      };

      # Optional real-Firefox engine for ketch-web-access. The npm package only;
      # the browser itself is fetched at runtime with `npx camoufox-js fetch`
      # (~660MB into XDG_CACHE_HOME/camoufox).
      mkCamoufoxJs = pkgs:
        let
          deps = pkgs.buildNpmPackage {
            pname = "camoufox-js-deps";
            version = "0.13.0";
            src = ./nix/camoufox-js;
            dontNpmBuild = true;
            postPatch = ''
              cp ${./nix/locks/camoufox-js.json} package-lock.json
            '';
            npmDepsFetcherVersion = 2;
            dontFixup = true;
            npmDepsHash = "sha256-0HT4z9QgmfEiVX0dNop8GJdJ5zdtb1cW1IrukZbjxCs=";
          };
        in
        pkgs.runCommand "camoufox-js-0.13.0" { } ''
          mkdir -p $out/lib/node_modules
          cp -a ${deps}/lib/node_modules/. $out/lib/node_modules/
          chmod -R u+w $out
        '';

      # REA ("Reverse Engineer Anything"): the `rea` CLI and its MCP server.
      # The published npm tarball already ships the compiled dist/ and the
      # reverse-engineer-anything skill, so this only installs it plus its
      # production dependencies. nix/rea-agents/package.json is a thin shim so
      # the lock stays self-contained, the same shape as nix/camoufox-js.
      mkReaAgents = pkgs:
        let
          version = "6.10.1";
          deps = pkgs.buildNpmPackage {
            pname = "rea-agents-deps";
            inherit version;
            src = ./nix/rea-agents;
            dontNpmBuild = true;
            # frida is optional and its install script downloads a toolchain;
            # the sandbox has no network, so leave it out and REA reports it
            # unavailable instead of failing the whole build.
            npmFlags = [ "--omit=optional" ];
            postPatch = ''
              cp ${./nix/locks/rea-agents.json} package-lock.json
            '';
            npmDepsFetcherVersion = 2;
            dontFixup = true;
            npmDepsHash = "sha256-6/4r2qZKsjwvh9tZQaS+1mCzPypPv9FH2Hw0cIwHkEk=";
          };
        in
        pkgs.runCommand "rea-agents-${version}" {
          nativeBuildInputs = [ pkgs.makeWrapper ];
        } ''
          pkg="$out/lib/node_modules/rea-agents-nix/node_modules/rea-agents"
          mkdir -p $out/lib/node_modules
          cp -a ${deps}/lib/node_modules/. $out/lib/node_modules/
          chmod -R u+w $out
          mkdir -p $out/bin
          makeWrapper ${pkgs.nodejs}/bin/node $out/bin/rea \
            --add-flags "$pkg/scripts/rea.mjs"
          ln -s rea $out/bin/rea-agents
          # The bundled skill is the workflow instruction set the agent loads.
          mkdir -p $out/share
          cp -a "$pkg/skills/reverse-engineer-anything" $out/share/
          install -Dm644 "$pkg/LICENSE" $out/share/licenses/rea-agents/LICENSE
        '';

      # Playwright MCP: Microsoft's browser-automation MCP server. The npm
      # tarball ships compiled JS, so this only installs it plus its deps;
      # nix/playwright-mcp/package.json is the usual shim. --ignore-scripts
      # stops playwright's postinstall from downloading browsers, because the
      # module points it at nixpkgs Chromium instead.
      mkPlaywrightMcp = pkgs:
        let
          version = "0.0.86";
          deps = pkgs.buildNpmPackage {
            pname = "playwright-mcp-deps";
            inherit version;
            src = ./nix/playwright-mcp;
            dontNpmBuild = true;
            npmFlags = [ "--ignore-scripts" ];
            postPatch = ''
              cp ${./nix/locks/playwright-mcp.json} package-lock.json
            '';
            npmDepsFetcherVersion = 2;
            dontFixup = true;
            npmDepsHash = "sha256-6xJeod7VF5weOWcdMUcgvM4yCARQPzlZ45RBGoHycEA=";
          };
        in
        pkgs.runCommand "playwright-mcp-${version}" {
          nativeBuildInputs = [ pkgs.makeWrapper ];
        } ''
          pkg="$out/lib/node_modules/playwright-mcp-nix/node_modules/@playwright/mcp"
          mkdir -p $out/lib/node_modules
          cp -a ${deps}/lib/node_modules/. $out/lib/node_modules/
          chmod -R u+w $out
          mkdir -p $out/bin
          makeWrapper ${pkgs.nodejs}/bin/node $out/bin/playwright-mcp \
            --add-flags "$pkg/cli.js"
          install -Dm644 "$pkg/LICENSE" $out/share/licenses/playwright-mcp/LICENSE
        '';

      # agent-tui: the virtual-terminal driver behind the `tui` extension.
      # Upstream publishes one prebuilt binary per platform, so this is a
      # download plus autoPatchelfHook (the Linux binary links glibc and
      # libgcc_s by absolute path) — no Rust toolchain, no build.
      mkAgentTui = pkgs:
        let
          version = "1.1.0";
          assets = {
            "x86_64-linux" = {
              asset = "agent-tui-linux-x64";
              hash = "sha256-N6F6n85weixvx6cwuHGZLdM4JDYtjQSwKxzyBlj8iJg=";
            };
            "aarch64-linux" = {
              asset = "agent-tui-linux-arm64";
              hash = "sha256-/8pvUOAw3KWS+qCCKf1L16G4lelcz7MEMuikVBKZ4ys=";
            };
            "x86_64-darwin" = {
              asset = "agent-tui-darwin-x64";
              hash = "sha256-gcBxr7TfPGiAWevmM29UPP5eeQghR9NXEnTCUI6nmMs=";
            };
            "aarch64-darwin" = {
              asset = "agent-tui-darwin-arm64";
              hash = "sha256-Da7UlaLZCsznpyDNXvlMdhPFSxJ3v/x0ZrmY8+3wI7U=";
            };
          };
          asset =
            assets.${pkgs.stdenv.hostPlatform.system}
              or (throw "agent-tui ${version} has no binary for ${pkgs.stdenv.hostPlatform.system}");
        in
        pkgs.stdenv.mkDerivation {
          pname = "agent-tui";
          inherit version;
          src = pkgs.fetchurl {
            url = "https://github.com/pproenca/agent-tui/releases/download/v${version}/${asset.asset}";
            hash = asset.hash;
          };
          dontUnpack = true;
          dontConfigure = true;
          dontBuild = true;
          nativeBuildInputs = lib.optionals pkgs.stdenv.hostPlatform.isLinux [ pkgs.autoPatchelfHook ];
          buildInputs = lib.optionals pkgs.stdenv.hostPlatform.isLinux [ pkgs.stdenv.cc.cc.lib ];
          installPhase = ''
            install -Dm755 $src $out/bin/agent-tui
          '';
          meta = {
            description = "TUI automation for AI agents: control any terminal app from code";
            homepage = "https://github.com/pproenca/agent-tui";
            license = lib.licenses.mit;
            mainProgram = "agent-tui";
            platforms = [
              "x86_64-linux"
              "aarch64-linux"
              "x86_64-darwin"
              "aarch64-darwin"
            ];
          };
        };

      extensionNames = builtins.attrNames extensionSpecs;
      mkExtensionPkgs = pkgs: lib.mapAttrs (name: spec: mkPiExtension pkgs (spec // { inherit name; })) extensionSpecs;

      # Browser shared libraries. Both renderers need them and NixOS ships none
      # of them on a default path: Camoufox's Firefox fork (glib, gtk, nss, ...)
      # and Ketch's bundled Chromium, which fails to launch without libdrm,
      # libgbm and expat even though `ketch doctor` reports the binary as ok.
      browserLibs = pkgs: with pkgs; [
        alsa-lib
        at-spi2-atk
        at-spi2-core
        cairo
        cups
        dbus
        expat
        glib
        gtk3
        libdrm
        libgbm
        libgcrypt
        libglvnd
        libx11
        libxcb
        libxcomposite
        libxdamage
        libxext
        libxfixes
        libxkbcommon
        libxrandr
        libxshmfence
        libxt
        nspr
        nss
        pango
      ];
    in
    {
      # pi itself, pinned to one version: upstream's prebuilt release tarballs.
      # Nothing here moves when your lock is updated — bumping pi is a deliberate
      # edit of piVersion + piAssets.
      lib.piVersion = piVersion;

      overlays.default = final: _prev: {
        pi = final.callPackage ./nix/pi.nix {
          version = piVersion;
          assets = piAssets;
        };
        pi-coding-agent = final.pi;
      };

      packages = forAllSystems (
        pkgs:
        let
          ketch = pkgs.ketch;
          camoufox-js = mkCamoufoxJs pkgs;
          rea-agents = mkReaAgents pkgs;
          playwright-mcp-server = mkPlaywrightMcp pkgs;
          agent-tui = mkAgentTui pkgs;
          extensions = mkExtensionPkgs pkgs;
          attentionSound = import ./nix/attention-sound.nix { inherit pkgs; };

          pi = pkgs.callPackage ./nix/pi.nix {
            version = piVersion;
            assets = piAssets;
          };
        in
        rec {
          inherit ketch camoufox-js rea-agents playwright-mcp-server agent-tui pi attentionSound;

          # All extensions in one output, for inspection or `pi install`.
          pi-setup = pkgs.symlinkJoin {
            name = "pi-setup";
            paths = builtins.attrValues extensions;
          };
        } // extensions
      );

      # Import this from a Home Manager config that already uses pi-flake; it
      # fills in programs.pi-coding-agent: this repo's extensions in a nix-owned
      # settings.json, ketch on PATH, and the env the web extension needs.
      #
      # Extensions are not installed with `pi install`. They are declared in
      # settings.json (which this module owns), so a rebuild swaps the package
      # list atomically instead of appending to it on every activation.
      # Requires pi-flake's Home Manager module to be imported (it declares
      # programs.pi-coding-agent). This module deliberately does NOT import
      # pi-flake itself: doing so would pull a second, independent copy of that
      # flake into your lock and duplicate every option it declares.
      homeManagerModules.default =
        { config, lib, pkgs, ... }:
        let
          cfg = config.programs.pi-setup;
          own = self.packages.${pkgs.stdenv.hostPlatform.system};

          # pi-subagents needs the web tools passed explicitly: foreground
          # children do not inherit the parent's extensions.
          webExtension = "${own.ketch-web-access}";
          webSubagents = { subagentOnlyExtensions = [ webExtension ]; };

          # Merged under whatever the user put in programs.pi-setup.subagents.
          subagentsSettings = {
            defaultSubagentOnlyExtensions = [ webExtension ];
            agentOverrides = {
              researcher = webSubagents;
              evidence-auditor = webSubagents;
            };
          } // cfg.subagents;

          # Store paths substituted into the agent definitions, so the doc-writer
          # and code-checker children load their extension without it being
          # installed for the main session.
          renderAgent = text:
            lib.replaceStrings [ "@OPENWIKI@" "@PI_LENS@" "@KETCH_WEB_ACCESS@" ] [
              "${own.openwiki}"
              "${own.pi-lens}"
              "${own.ketch-web-access}"
            ] text;

          builtinAgents = {
            researcher = builtins.readFile ./nix/agents/researcher.md;
            planner = builtins.readFile ./nix/agents/planner.md;
            coder = builtins.readFile ./nix/agents/coder.md;
            doc-writer = builtins.readFile ./nix/agents/doc-writer.md;
            code-checker = builtins.readFile ./nix/agents/code-checker.md;
          };

          agents = lib.mapAttrs (_: renderAgent) (builtinAgents // cfg.agents);

          # Extensions whose tools belong to a subagent only. Symlinking them into
          # ~/.pi/agent/extensions would load them in every session, and pi
          # appends every registered tool to the system prompt.
          agentOnlyExtensions = [ "openwiki" "pi-lens" ];
          sessionExtensions = lib.subtractLists agentOnlyExtensions extensionNames;

          # The X tooling the virtual-display extension shells out to.
          displayPackages = with pkgs; [
            xvfb
            openbox
            xdotool
            wmctrl
            imagemagick
            x11vnc
            tigervnc
          ];
          displayEnv = lib.optionalAttrs cfg.virtualDisplay {
            XVFB_BIN = "${pkgs.xvfb}/bin/Xvfb";
            WM_BIN = "${pkgs.openbox}/bin/openbox";
            XDOTOOL_BIN = "${pkgs.xdotool}/bin/xdotool";
            WMCTRL_BIN = "${pkgs.wmctrl}/bin/wmctrl";
            MAGICK_IMPORT_BIN = "${pkgs.imagemagick}/bin/import";
            X11VNC_BIN = "${pkgs.x11vnc}/bin/x11vnc";
            VNCVIEWER_BIN = "${pkgs.tigervnc}/bin/vncviewer";
          };

          # REA provider/tool paths. REA rejects relative tool configuration, so
          # every value is an absolute store path. The binary-layout/crash and
          # firmware analyzers are Linux-only, and pwntools is Linux x64.
          linux = pkgs.stdenv.hostPlatform.isLinux;
          linuxX64 = linux && pkgs.stdenv.hostPlatform.isx86_64;
          pwntoolsPython = pkgs.python3.withPackages (ps: [ ps.pwntools ]);
          reaEnv =
            lib.optionalAttrs cfg.rea {
              REA_BIN = "${own.rea-agents}/bin/rea";
            }
            // lib.optionalAttrs (cfg.rea && cfg.reaGhidra) {
              GHIDRA_INSTALL_DIR = "${pkgs.ghidra}/lib/ghidra";
              JAVA_HOME = "${pkgs.jdk21.home}";
            }
            // lib.optionalAttrs (cfg.rea && cfg.reaBrowser) {
              REA_BROWSER_EXECUTABLE = "${pkgs.chromium}/bin/chromium";
            }
            // lib.optionalAttrs (cfg.rea && cfg.reaBrowser && linux) {
              # The store has no setuid helper, so Chromium cannot sandbox itself.
              REA_BROWSER_NO_SANDBOX = "true";
            }
            // lib.optionalAttrs (cfg.rea && cfg.reaFoundationTools && linux) {
              # prlimit defaults to /usr/bin/prlimit, which NixOS does not have.
              REA_FIRMWARE_PRLIMIT_COMMAND = "${pkgs.util-linux}/bin/prlimit";
              REA_EVM_PRLIMIT_COMMAND = "${pkgs.util-linux}/bin/prlimit";
              REA_JAVASCRIPT_PRLIMIT_COMMAND = "${pkgs.util-linux}/bin/prlimit";
              REA_BINWALK_COMMAND = "${pkgs.binwalk}/bin/binwalk";
              REA_UNBLOB_COMMAND = "${pkgs.unblob}/bin/unblob";
              REA_MITMDUMP_COMMAND = "${pkgs.mitmproxy}/bin/mitmdump";
            }
            // lib.optionalAttrs (cfg.rea && cfg.reaFoundationTools && linuxX64) {
              REA_PWNTOOLS_PYTHON = "${pwntoolsPython}/bin/python3";
            };

          # Playwright MCP: same idea, the browser is a store path. On macOS
          # nixpkgs builds no Chromium, so the server falls back to its own
          # `chrome` channel there.
          playwrightEnv =
            lib.optionalAttrs cfg.playwright {
              PLAYWRIGHT_MCP_BIN = "${own.playwright-mcp-server}/bin/playwright-mcp";
              PLAYWRIGHT_HEADLESS = lib.boolToString cfg.playwrightHeadless;
            }
            // lib.optionalAttrs (cfg.playwright && linux) {
              PLAYWRIGHT_CHROMIUM = "${pkgs.chromium}/bin/chromium";
            };
          toolEnv = reaEnv // playwrightEnv;
        in
        {
          # pi-flake supplies the programs.pi-coding-agent option surface; this
          # module fills it in and pins the pi binary. Import it here so your
          # config only needs this one module.
          imports = [ pi-flake.homeManagerModules.default ];

          options.programs.pi-setup = {
            enable = lib.mkEnableOption "pi extensions from pi_setup_303";

            pi = lib.mkOption {
              type = lib.types.package;
              default = pkgs.pi;
              defaultText = lib.literalExpression "the pinned pi in this flake";
              description = "The pi binary. Pinned here so a lock update cannot move it.";
            };

            extensions = lib.mkOption {
              type = lib.types.listOf lib.types.str;
              default = lib.optionalAttrs cfg.linkExtensions (
                # pi-subagents only discovers package-provided agents from
                # settings.json packages or npm dirs, never from
                # ~/.pi/agent/extensions. Listing the symlink paths here makes
                # pi-subagents see agents that ship inside a package. pi
                # resolves both routes to the same real path and loads the
                # extension once.
                map (name: "${config.home.homeDirectory}/.pi/agent/extensions/${name}") sessionExtensions
              );
              defaultText = lib.literalExpression ''"the symlinked extension paths"'';
              description = ''
                Pi package sources written into settings.json. Defaults to the
                symlinked paths under ~/.pi/agent/extensions, which is what
                makes pi-subagents aware of agents that ship inside a package.
                Add npm:/git: sources here for anything else.
              '';
            };

            agents = lib.mkOption {
              type = lib.types.attrsOf lib.types.lines;
              default = { };
              example = lib.literalExpression ''
                {
                  "planner" = "---\nname: planner\n...";
                }
              '';
              description = ''
                Agent definitions written to ~/.pi/agent/agents/<name>.md,
                merged over the loop agents this module ships (planner, coder,
                doc-writer, code-checker, researcher). A user agent outranks a
                package agent, so these win.
              '';
            };

            agentsMd = lib.mkOption {
              type = lib.types.bool;
              default = true;
              description = ''
                Write the always-on rules to ~/.pi/agent/AGENTS.md: the work
                loop, the git ban, devenv, the virtual display, and the size
                discipline. Set to false if you maintain that file yourself.
              '';
            };

            virtualDisplay = lib.mkOption {
              type = lib.types.bool;
              default = true;
              description = ''
                Put Xvfb, openbox, xdotool, wmctrl, ImageMagick, x11vnc and
                tigervnc on PATH and point the virtual-display extension at
                them. Gives the agent a private X screen it can run GUI apps on,
                click, screenshot, and share to your monitor over VNC when you
                need to log in yourself.
              '';
            };

            subagents = lib.mkOption {
              type = lib.types.attrs;
              default = { };
              example = lib.literalExpression ''
                {
                  defaultModel = "stealth/space-bunny-alpha";
                }
              '';
              description = ''
                Merged into settings.json under `subagents`. The module fills in
                what pi-subagents needs to work with the packages here —
                foreground children do not inherit extensions, so
                ketch-web-access is passed explicitly to every subagent, and to
                the researcher/evidence-auditor builtins that require its tools.
              '';
            };

            linkExtensions = lib.mkOption {
              type = lib.types.bool;
              default = true;
              description = ''
                Symlink every extension package into
                ~/.pi/agent/extensions/<name> instead of listing store paths in
                settings.json. Same content either way; symlinks are readable
                in pi's startup output and in error messages.
              '';
            };

            settings = lib.mkOption {
              type = lib.types.attrs;
              default = { };
              example = lib.literalExpression ''
                {
                  defaultModel = "stealth/ox-alpha";
                  defaultProvider = "openrouter";
                  theme = "dark";
                }
              '';
              description = ''
                Extra contents for ~/.pi/agent/settings.json, merged under the
                package list. Only `packages` is managed by this module; put
                model, theme and shell settings here.
              '';
            };

            ketch = lib.mkOption {
              type = lib.types.package;
              default = pkgs.ketch;
              defaultText = lib.literalExpression "pkgs.ketch";
              description = "The ketch CLI that ketch-web-access shells out to.";
            };

            agentTui = lib.mkOption {
              type = lib.types.package;
              default = own.agent-tui;
              defaultText = lib.literalExpression "this flake's agent-tui package";
              description = "The agent-tui binary the tui extension shells out to.";
            };

            videoTools = lib.mkOption {
              type = lib.types.bool;
              default = true;
              description = ''
                Put ffmpeg and yt-dlp on PATH. ketch-web-access uses them for
                video transcripts and frame extraction; without them a video URL
                only returns its page.
              '';
            };

            camoufox = lib.mkOption {
              type = lib.types.bool;
              default = false;
              description = ''
                Make the Camoufox client available to ketch-web-access
                (fetch_content engine "camoufox"). The browser itself is a
                separate one-off download: npx camoufox-js fetch.
              '';
            };

            rea = lib.mkOption {
              type = lib.types.bool;
              default = true;
              description = ''
                Package REA (rea-agents) and register its MCP server for pi, and
                install the reverse-engineer-anything skill under
                ~/.agents/skills. The extension registers the server at load
                time, so ~/.pi/agent/mcp.json is never written.
              '';
            };

            reaGhidra = lib.mkOption {
              type = lib.types.bool;
              default = builtins.elem pkgs.stdenv.hostPlatform.system [
                "x86_64-linux"
                "aarch64-linux"
                "aarch64-darwin"
              ];
              defaultText = lib.literalExpression "true where nixpkgs builds Ghidra";
              description = ''
                Point REA at nixpkgs Ghidra (12.1.x) and its JDK 21 for native
                binary analysis. Ghidra is not put on PATH; only REA is told
                where it lives. nixpkgs has no x86_64-darwin build.
              '';
            };

            reaBrowser = lib.mkOption {
              type = lib.types.bool;
              default = pkgs.stdenv.hostPlatform.isLinux;
              defaultText = lib.literalExpression "true on Linux";
              description = ''
                Point REA at nixpkgs Chromium for CDP page observation,
                Playwright scenario capture and website module tracing. On
                Linux the sandbox is disabled because the store has no setuid
                helper. nixpkgs builds Chromium for Linux only; on macOS set
                REA_BROWSER_EXECUTABLE yourself or leave this off.
              '';
            };

            reaFoundationTools = lib.mkOption {
              type = lib.types.bool;
              default = pkgs.stdenv.hostPlatform.isLinux;
              defaultText = lib.literalExpression "true on Linux";
              description = ''
                Wire the Linux analyzers REA verifies: pwntools (ELF layout,
                recorded crashes, Linux x64), Binwalk + Unblob (firmware) and
                mitmdump (native network captures).
              '';
            };

            playwright = lib.mkOption {
              type = lib.types.bool;
              default = true;
              description = ''
                Package Microsoft's Playwright MCP server and register it for
                pi, so the agent can drive a real browser: navigate, click,
                type and inspect live pages through accessibility snapshots.
                Complements ketch-web-access (fetch/search) and REA (passive
                observation).
              '';
            };

            playwrightHeadless = lib.mkOption {
              type = lib.types.bool;
              default = true;
              description = ''
                Run the Playwright browser headless. Set to false on a machine
                with a display when you want to watch the browser work.
              '';
            };


          };

          config = lib.mkIf cfg.enable {
            # libnotify gives notify-send: pi-notify and attention-notify both
            # shell out to it for desktop notifications, and NixOS ships no
            # notifier by default, so without this nothing is ever notified.
            home.packages = [ cfg.ketch pkgs.libnotify cfg.agentTui ]
              ++ lib.optionals cfg.rea [ own.rea-agents ]
              ++ lib.optionals cfg.playwright [ own.playwright-mcp-server ]
              ++ lib.optionals cfg.virtualDisplay displayPackages
              ++ lib.optionals cfg.videoTools [ pkgs.ffmpeg pkgs.yt-dlp ];

            # Absolute store paths for the MCP servers, so the CLIs also work
            # from a plain shell, not only from pi.
            home.sessionVariables = toolEnv;

            # ~/.pi/agent/extensions/<name> -> /nix/store/... so pi finds each
            # extension by its real name instead of a store hash.
            home.file =
              lib.optionalAttrs cfg.linkExtensions (
                lib.listToAttrs (
                  map (name: {
                    name = ".pi/agent/extensions/${name}";
                    value = { source = "${own.${name}}"; };
                  }) sessionExtensions
                )
              )
              // lib.optionalAttrs cfg.agentsMd {
                ".pi/agent/AGENTS.md".source = ./nix/agents/AGENTS.md;
              }
              // lib.mapAttrs' (name: value: lib.nameValuePair ".pi/agent/agents/${name}.md" { text = value; }) agents
              // lib.optionalAttrs cfg.rea {
                # pi discovers ~/.agents/skills; this is REA's own skill root.
                ".agents/skills/reverse-engineer-anything".source = "${own.rea-agents}/share/reverse-engineer-anything";
              };


            programs.pi-coding-agent = {
              enable = true;
              package = cfg.pi;
              agentFiles.settings.value = cfg.settings // {
                packages = cfg.extensions;
                # `settings.subagents` used to be dropped here without a word:
                # the module's wiring replaced the whole key. Merge instead, so
                # a user value wins over the module default but cannot vanish.
                subagents = subagentsSettings // (cfg.settings.subagents or { });
              };
              extraEnv = {
                KETCH_BIN = "${cfg.ketch}/bin/ketch";
                # the tui extension drives its own binary rather than PATH lookup
                AGENT_TUI_BIN = "${cfg.agentTui}/bin/agent-tui";
                # attention-notify plays this generated chime instead of a system sound.
                PI_ATTENTION_SOUND = "${own.attentionSound}";
              }
              // lib.optionalAttrs cfg.camoufox {
                # The worker resolves camoufox-js from this directory.
                CAMOUFOX_JS = "${own.camoufox-js}/lib/node_modules/camoufox-js-nix/node_modules";
              }
              // toolEnv
              // displayEnv
              // lib.optionalAttrs (pkgs.stdenv.hostPlatform.isLinux) {
                # Camoufox's Firefox binary links against libraries NixOS does not
                # put on any default path. cc.lib is included because pi's own
                # wrapper prefixes it, and extraEnv replaces (not appends) to it.
                LD_LIBRARY_PATH = lib.makeLibraryPath (browserLibs pkgs ++ [ pkgs.stdenv.cc.cc.lib ]);
              };
            };
          };
        };

      checks = forAllSystems (
        pkgs:
        let
          runTests = name: pkgs.runCommand "pi-${name}-tests" { nativeBuildInputs = [ pkgs.nodejs pkgs.curl ]; } ''
            cp -r ${./extensions/${name}} src
            chmod -R u+w src
            cd src
            node --experimental-strip-types --test --test-force-exit test/*.test.ts
            touch $out
          '';
        in
        {
          # Pure-logic tests: no npm, no network.
          ketch-web-access = runTests "ketch-web-access";
          decider = runTests "decider";
          attention-notify = runTests "attention-notify";
          tui = runTests "tui";
          rea-mcp = runTests "rea-mcp";
          playwright-mcp = runTests "playwright-mcp";
          virtual-display = runTests "virtual-display";
          session-cost = runTests "session-cost";
        }
      );

      devShells = forAllSystems (
        pkgs:
        let
          own = self.packages.${pkgs.stdenv.hostPlatform.system};
        in
        {
          # Development lives in devenv.nix (`devenv shell`); this is only a
          # fallback for people without devenv installed.
          default = pkgs.mkShell {
            name = "pi-setup";
            packages = [
              pkgs.nodejs
              pkgs.git
              pkgs.ffmpeg
              pkgs.yt-dlp
              pkgs.gh
              pkgs.cacert
              own.ketch
              own.agent-tui
              own.ketch-web-access
            ];
            LD_LIBRARY_PATH = lib.makeLibraryPath (browserLibs pkgs);
          };
        }
      );

      # Shared with devenv.nix so the browser library list lives in one place.
      lib.browserLibs = browserLibs;
    };
}
