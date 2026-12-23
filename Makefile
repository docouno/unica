include .devkit/runtime/devkit.mk
include .devkit/runtime/toolchains.env

VISUAL_IMAGE := devkit-visual-desktop:$(DEVKIT_DESKTOP_RECIPE_HASH)
PLAYWRIGHT_CACHE := $(or $(XDG_CACHE_HOME),$(HOME)/.cache)/ms-playwright
VISUAL_MAKE = env -u MAKEFLAGS -u MFLAGS -u MAKEOVERRIDES -u GNUMAKEFLAGS $(MAKE) --no-print-directory
VISUAL_CONTAINER_FLAGS = --rm --init --network none --read-only --shm-size=256m \
	--cap-drop ALL --security-opt no-new-privileges:true \
	--security-opt seccomp=.devkit/runtime/desktop-seccomp.json \
	--tmpfs /tmp:rw,noexec,nosuid,size=128m -u "$$(id -u):$$(id -g)" \
	-e HOME=/tmp -e PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
	-v "$$(pwd):/workspace:ro" -w /workspace/apps/playground

.PHONY: visual-setup visual test-browser

ifneq ($(filter visual,$(MAKECMDGOALS)),)
ifneq ($(filter command,$(origin section) $(origin theme)),)
$(error visual: section and theme are retired. Use tab with slice or block, and family with scheme)
endif
endif

visual-setup:
	@# Validate accepted inputs/receipts and real pnpm resolution before reusing dependencies.
	@mkdir -p .devkit/cache
	@preflight_err="$$(mktemp .devkit/cache/visual-preflight.XXXXXX)" || exit 1; \
	trap 'rm -f "$$preflight_err"' EXIT; \
	if ! ( $(VISUAL_MAKE) doctor >/dev/null 2>"$$preflight_err" && \
		$(VISUAL_MAKE) exec app=playground command='node scripts/visual-ready.mjs' >/dev/null 2>"$$preflight_err" ); then \
		if ! $(VISUAL_MAKE) setup app=playground; then \
			if [ -s "$$preflight_err" ]; then \
				printf '%s\n' 'visual-setup: initial preflight failure:' >&2; \
				cat "$$preflight_err" >&2; \
			fi; \
			exit 1; \
		fi; \
		$(VISUAL_MAKE) doctor || exit 1; \
		if ! $(VISUAL_MAKE) exec app=playground command='node scripts/visual-ready.mjs'; then \
			printf '%s\n' \
				'visual-setup: renderer dependency probe still failed after make setup.' \
				'pnpm repeat install can skip missing files inside an existing node_modules tree.' \
				'Recover manually with: rm -rf node_modules apps/*/node_modules packages/*/node_modules && make setup' >&2; \
			exit 1; \
		fi; \
	fi
	@docker image inspect $(VISUAL_IMAGE) >/dev/null 2>&1 || \
		docker build -f .devkit/runtime/desktop.Dockerfile -t $(VISUAL_IMAGE) .devkit/runtime
	@mkdir -p "$(PLAYWRIGHT_CACHE)"
	@# Probe the installed headless shell; executablePath() points to full Chromium.
	@flock "$(PLAYWRIGHT_CACHE)/.install.lock" sh -c '\
		probe() { \
			docker run --pull=never $(VISUAL_CONTAINER_FLAGS) \
				-v "$(PLAYWRIGHT_CACHE):/ms-playwright:ro" \
				$(VISUAL_IMAGE) \
				node --input-type=module -e "const { chromium } = await import(\"playwright-core\"); const browser = await chromium.launch({ chromiumSandbox: false }); await browser.close();"; \
		}; \
		if ! probe >/dev/null 2>&1; then \
			docker run --pull=never --rm --init \
				-u "$$(id -u):$$(id -g)" \
				-e HOME=/tmp/pw-home \
				-e PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
				-v "$$(pwd):/workspace:ro" \
				-v "$(PLAYWRIGHT_CACHE):/ms-playwright" \
				-w /workspace/apps/playground \
				$(VISUAL_IMAGE) \
				node ./node_modules/playwright-core/cli.js install chromium --only-shell --force --no-remove || exit 1; \
			probe; \
		fi'

# The renderer resolves workspace package exports to source through Vite.
visual: visual-setup
	@mkdir -p .artifacts/visual .devkit/cache/vite-visual
	@docker run $(VISUAL_CONTAINER_FLAGS) \
		-e VITE_CACHE_DIR=/cache/vite \
		-e VISUAL_ITEM="$${item}" \
		-e VISUAL_TAB="$${tab}" \
		-e VISUAL_FAMILY="$${family}" \
		-e VISUAL_SCHEME="$${scheme}" \
		-e VISUAL_SOLO="$${solo}" \
		-e VISUAL_SLICE="$${slice}" \
		-e VISUAL_MODE="$${mode}" \
		-e VISUAL_BLOCK="$${block}" \
		-e VISUAL_BOUNDS="$${bounds}" \
		-e VISUAL_SURFACE="$${surface}" \
		-e VISUAL_VP="$${vp}" \
		-e VISUAL_SCALE="$${scale}" \
		-e VISUAL_DIR="$${dir}" \
		-e VISUAL_RAW="$${raw}" \
		-e VISUAL_OUT="$${out}" \
		-v "$(PLAYWRIGHT_CACHE):/ms-playwright:ro" \
		-v "$$(pwd)/.devkit/cache/vite-visual:/cache/vite" \
		-v "$$(pwd)/.artifacts/visual:/workspace/.artifacts/visual" \
		$(VISUAL_IMAGE) \
		node scripts/visual.mjs

# Make may inherit command-line assignments through MAKEFLAGS. Keep literal
# values and let the launcher compare them with this Make process's argv.
ifneq ($(filter test-browser,$(MAKECMDGOALS)),)
override export BROWSER_OPTIONS := list suite scenario failed workers
# A malformed assignment such as suite:button becomes another goal. Catch it
# before Make can run the full catalog on the way to that unknown target.
override browser_option_goals := $(filter $(addsuffix %,$(BROWSER_OPTIONS)),$(MAKECMDGOALS))
ifneq ($(or $(browser_option_goals),$(findstring :,$(MAKECMDGOALS))),)
$(error test-browser: pass options as key=value. Use make test-browser list=1)
endif
override export BROWSER_KEYS := $(strip $(foreach key,$(.VARIABLES),$(if $(filter command,$(origin $(key))),$(key))))
ifneq ($(filter-out $(BROWSER_OPTIONS),$(BROWSER_KEYS)),)
$(error test-browser: unknown parameter. Use make test-browser list=1)
endif
$(foreach key,$(BROWSER_KEYS),$(eval override export BROWSER_$(key) := $$(value $(key))))
unexport $(BROWSER_OPTIONS)
endif

# Preparation is explicit so the test path never installs or downloads anything.
test-browser:
	@exec bash scripts/test-browser.sh "$(devkit_loader)" "$(PLAYWRIGHT_CACHE)" "$(VISUAL_IMAGE)" $(VISUAL_CONTAINER_FLAGS)
