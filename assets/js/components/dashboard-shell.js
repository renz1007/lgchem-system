/* ==========================================================================
   LG CHEM Management System — OOP Dashboard Shell Components
   Reusable Topbar, Sidebar, and Footer components mounted synchronously
   across all internal portals (admin, accounting, sales, after-sales,
   credit-collection) to enforce DRY layout markup.
   ========================================================================== */

const __SHELL_SCRIPT_SRC__ = document.currentScript ? document.currentScript.src : window.location.href;

class PathResolver {
    constructor(scriptSrc) {
        this.rootUrl = new URL('../../../', scriptSrc);
    }

    toUrl(repoRelativePath) {
        return new URL(repoRelativePath, this.rootUrl).href;
    }
}

class BaseComponent {
    render() {
        return '';
    }

    mount(selector) {
        const host = document.querySelector(selector);
        if (!host) return;
        host.outerHTML = this.render();
    }
}

class TopbarComponent extends BaseComponent {
    constructor(profileUrl) {
        super();
        this.profileUrl = profileUrl;
    }

    render() {
        return `
<header class="topbar">
    <button class="icon-btn" id="sidebarToggle" type="button"
        aria-label="Toggle navigation" aria-expanded="true" aria-controls="sidebar">
        <i class="fa-solid fa-bars"></i>
    </button>

    <div class="brand">LG CHEM <span>Trading and Manufacturing</span></div>
    <div class="system-name">Management System</div>

    <div class="top-actions">
        <button class="icon-btn" id="themeToggle" type="button" aria-label="Toggle dark mode" title="Dark mode">
            <i class="fa-solid fa-moon"></i>
        </button>

        <div class="profile-container">
            <button class="icon-btn" id="profileButton" type="button"
                aria-label="Profile" aria-expanded="false" aria-controls="profileDropdown">
                <i class="fa-solid fa-user"></i>
            </button>

            <div class="profile-dropdown" id="profileDropdown">
                <a href="${this.profileUrl}" class="dropdown-item">
                    <i class="fa-solid fa-user"></i> Profile
                </a>
                <button class="dropdown-item logout-btn" id="logoutButton" type="button">
                    <i class="fa-solid fa-right-from-bracket"></i> Logout
                </button>
            </div>
        </div>
    </div>
</header>`.trim();
    }
}

class SidebarComponent extends BaseComponent {
    constructor(portalConfig, currentPagePath, pathResolver) {
        super();
        this.config = portalConfig;
        this.currentPagePath = currentPagePath;
        this.resolver = pathResolver;
    }

    renderWorkspaceNav() {
        const links = this.config.workspace.map((item) => {
            const isActive = item.path === this.currentPagePath;
            const activeAttr = isActive ? ' class="active" aria-current="page"' : '';
            const href = this.resolver.toUrl(item.path);
            return `<a href="${href}"${activeAttr}><span class="nav-icon"><i class="${item.icon}"></i></span>${item.label}</a>`;
        }).join('\n        ');

        return `
    <nav aria-label="Main navigation">
        <div class="nav-label">Workspace</div>
        ${links}
    </nav>`;
    }

    renderDivisionsNav() {
        if (!this.config.divisions || !this.config.divisions.length) return '';

        const groups = this.config.divisions.map((group) => {
            const hasActiveChild = group.items.some((item) => item.path === this.currentPagePath);
            const openAttr = hasActiveChild ? ' open' : '';
            const itemsHtml = group.items.map((item) => {
                const isActive = item.path === this.currentPagePath;
                const activeAttr = isActive ? ' class="active" aria-current="page"' : '';
                const href = this.resolver.toUrl(item.path);
                return `<a href="${href}"${activeAttr}>${item.label}</a>`;
            }).join('\n            ');

            return `
        <details class="nav-dropdown"${openAttr}>
            <summary><i class="${group.icon}"></i> ${group.title}</summary>
            <div class="nav-dropdown-items">
            ${itemsHtml}
            </div>
        </details>`;
        }).join('\n');

        return `
    <nav aria-label="${this.config.divisionLabel}">
        <div class="nav-label">${this.config.divisionLabel}</div>${groups}
    </nav>`;
    }

    render() {
        return `
<aside class="sidebar" id="sidebar">
    <div class="school">
        <strong>LG CHEM</strong>
        <div class="system">Management System</div>
    </div>
${this.renderWorkspaceNav()}
${this.renderDivisionsNav()}
</aside>`.trim();
    }
}

class FooterComponent extends BaseComponent {
    constructor(companyName = 'LG CHEM Trading and Manufacturing. All rights reserved.') {
        super();
        this.companyName = companyName;
    }

    render() {
        const year = new Date().getFullYear();
        return `<footer class="footer">&copy; <span id="footerYear">${year}</span> ${this.companyName}</footer>`;
    }
}

class DashboardShell {
    constructor(portalKey, currentPagePath, scriptSrc) {
        this.resolver = new PathResolver(scriptSrc);
        this.config = window.PortalConfig.get(portalKey);
        this.topbar = new TopbarComponent(this.resolver.toUrl(this.config.profilePath));
        this.sidebar = new SidebarComponent(this.config, currentPagePath, this.resolver);
        this.footer = new FooterComponent();
    }

    mountAll() {
        this.topbar.mount('[data-shell="topbar"]');
        this.sidebar.mount('[data-shell="sidebar"]');
        this.footer.mount('[data-shell="footer"]');
    }

    static init() {
        const { portal, page } = document.body.dataset;
        if (!portal || !window.PortalConfig) return;
        const shell = new DashboardShell(portal, page || '', __SHELL_SCRIPT_SRC__);
        shell.mountAll();
    }
}

window.DashboardShell = DashboardShell;
DashboardShell.init();
