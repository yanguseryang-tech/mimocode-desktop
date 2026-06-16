const XIAOMI_THEMES = {
    'midnight-black': {
        name: '暗夜黑', desc: 'SU7 经典黑', preview: '#0a0a0a', accent: '#FF6900',
        vars: {
            '--bg-primary': '#0a0a0a', '--bg-secondary': '#111111', '--bg-tertiary': '#1a1a1a',
            '--bg-card': '#161616', '--bg-hover': '#222222', '--bg-active': '#2a2a2a',
            '--text-primary': '#f5f5f5', '--text-secondary': '#b0b0b0', '--text-muted': '#666666',
            '--accent': '#FF6900', '--accent-hover': '#FF7A1a',
            '--accent-dim': 'rgba(255, 105, 0, 0.12)', '--accent-glow': 'rgba(255, 105, 0, 0.25)',
            '--border': 'rgba(255, 255, 255, 0.06)', '--border-accent': 'rgba(255, 105, 0, 0.3)',
        }
    },
    'olive-green': {
        name: '橄榄绿', desc: 'SU7 Ultra 橄榄绿', preview: '#0a1a0f', accent: '#4ADE80',
        vars: {
            '--bg-primary': '#0a1a0f', '--bg-secondary': '#0f1f14', '--bg-tertiary': '#152a1b',
            '--bg-card': '#122218', '--bg-hover': '#1e3a26', '--bg-active': '#264a30',
            '--text-primary': '#f0fdf4', '--text-secondary': '#b0d4bb', '--text-muted': '#5a8a6a',
            '--accent': '#4ADE80', '--accent-hover': '#6BE89A',
            '--accent-dim': 'rgba(74, 222, 128, 0.12)', '--accent-glow': 'rgba(74, 222, 128, 0.25)',
            '--border': 'rgba(255, 255, 255, 0.06)', '--border-accent': 'rgba(74, 222, 128, 0.3)',
        }
    },
    'gulf-blue': {
        name: '海湾蓝', desc: 'SU7 海湾蓝', preview: '#0a0f1a', accent: '#38BDF8',
        vars: {
            '--bg-primary': '#0a0f1a', '--bg-secondary': '#0f1520', '--bg-tertiary': '#152030',
            '--bg-card': '#121828', '--bg-hover': '#1e2a40', '--bg-active': '#263850',
            '--text-primary': '#f0f9ff', '--text-secondary': '#a8c4e0', '--text-muted': '#5a7a9a',
            '--accent': '#38BDF8', '--accent-hover': '#5ECBFA',
            '--accent-dim': 'rgba(56, 189, 248, 0.12)', '--accent-glow': 'rgba(56, 189, 248, 0.25)',
            '--border': 'rgba(255, 255, 255, 0.06)', '--border-accent': 'rgba(56, 189, 248, 0.3)',
        }
    },
    'twilight-purple': {
        name: '霞光紫', desc: 'SU7 霞光紫', preview: '#120a1a', accent: '#C084FC',
        vars: {
            '--bg-primary': '#120a1a', '--bg-secondary': '#180f20', '--bg-tertiary': '#221530',
            '--bg-card': '#1a1028', '--bg-hover': '#2a1e40', '--bg-active': '#382a50',
            '--text-primary': '#faf5ff', '--text-secondary': '#c4a8e0', '--text-muted': '#7a5a9a',
            '--accent': '#C084FC', '--accent-hover': '#D0A0FE',
            '--accent-dim': 'rgba(192, 132, 252, 0.12)', '--accent-glow': 'rgba(192, 132, 252, 0.25)',
            '--border': 'rgba(255, 255, 255, 0.06)', '--border-accent': 'rgba(192, 132, 252, 0.3)',
        }
    },
    'sunrise-pink': {
        name: '霞光粉', desc: 'SU7 霞光粉', preview: '#1a0a10', accent: '#FB7185',
        vars: {
            '--bg-primary': '#1a0a10', '--bg-secondary': '#200f16', '--bg-tertiary': '#2a1520',
            '--bg-card': '#241018', '--bg-hover': '#3a1e2a', '--bg-active': '#4a2a38',
            '--text-primary': '#fff1f2', '--text-secondary': '#e0a8b4', '--text-muted': '#9a5a6a',
            '--accent': '#FB7185', '--accent-hover': '#FD8C9A',
            '--accent-dim': 'rgba(255, 113, 133, 0.12)', '--accent-glow': 'rgba(255, 113, 133, 0.25)',
            '--border': 'rgba(255, 255, 255, 0.06)', '--border-accent': 'rgba(255, 113, 133, 0.3)',
        }
    },
    'granite-gray': {
        name: '寒武岩灰', desc: 'SU7 寒武岩灰', preview: '#111318', accent: '#94A3B8',
        vars: {
            '--bg-primary': '#111318', '--bg-secondary': '#181a20', '--bg-tertiary': '#1e2028',
            '--bg-card': '#1a1c24', '--bg-hover': '#282a34', '--bg-active': '#32343e',
            '--text-primary': '#f1f5f9', '--text-secondary': '#b0b8c8', '--text-muted': '#606878',
            '--accent': '#94A3B8', '--accent-hover': '#A8B8C8',
            '--accent-dim': 'rgba(148, 163, 184, 0.12)', '--accent-glow': 'rgba(148, 163, 184, 0.25)',
            '--border': 'rgba(255, 255, 255, 0.06)', '--border-accent': 'rgba(148, 163, 184, 0.3)',
        }
    },
    'light': {
        name: '浅色', desc: '明亮模式', preview: '#ffffff', accent: '#2563EB',
        vars: {
            '--bg-primary': '#ffffff', '--bg-secondary': '#f8f9fa', '--bg-tertiary': '#f0f1f3',
            '--bg-card': '#ffffff', '--bg-hover': '#e9ecef', '--bg-active': '#dee2e6',
            '--text-primary': '#1a1a1a', '--text-secondary': '#495057', '--text-muted': '#868e96',
            '--accent': '#2563EB', '--accent-hover': '#1d4ed8',
            '--accent-dim': 'rgba(37, 99, 235, 0.08)', '--accent-glow': 'rgba(37, 99, 235, 0.15)',
            '--border': 'rgba(0, 0, 0, 0.08)', '--border-accent': 'rgba(37, 99, 235, 0.3)',
        }
    },
    'dark': {
        name: '深色', desc: '纯黑模式', preview: '#1e1e1e', accent: '#bb86fc',
        vars: {
            '--bg-primary': '#1e1e1e', '--bg-secondary': '#252526', '--bg-tertiary': '#2d2d2d',
            '--bg-card': '#2a2a2a', '--bg-hover': '#383838', '--bg-active': '#454545',
            '--text-primary': '#e0e0e0', '--text-secondary': '#b0b0b0', '--text-muted': '#808080',
            '--accent': '#bb86fc', '--accent-hover': '#cca8ff',
            '--accent-dim': 'rgba(187, 134, 252, 0.12)', '--accent-glow': 'rgba(187, 134, 252, 0.25)',
            '--border': 'rgba(255, 255, 255, 0.08)', '--border-accent': 'rgba(187, 134, 252, 0.3)',
        }
    },
    'system': {
        name: '跟随系统', desc: '自动匹配系统主题', preview: 'linear-gradient(135deg, #1e1e1e 50%, #ffffff 50%)', accent: '#888888',
        vars: {
            '--bg-primary': '#1e1e1e', '--bg-secondary': '#252526', '--bg-tertiary': '#2d2d2d',
            '--bg-card': '#2a2a2a', '--bg-hover': '#383838', '--bg-active': '#454545',
            '--text-primary': '#e0e0e0', '--text-secondary': '#b0b0b0', '--text-muted': '#808080',
            '--accent': '#bb86fc', '--accent-hover': '#cca8ff',
            '--accent-dim': 'rgba(187, 134, 252, 0.12)', '--accent-glow': 'rgba(187, 134, 252, 0.25)',
            '--border': 'rgba(255, 255, 255, 0.08)', '--border-accent': 'rgba(187, 134, 252, 0.3)',
        }
    }
};

const CURSOR_STYLES = {
    'default': { name: '默认', cursor: 'default' },
    'pointer': { name: '手型', cursor: 'pointer' },
    'crosshair': { name: '十字', cursor: 'crosshair' },
    'text': { name: '文本', cursor: 'text' },
    'grab': { name: '抓手', cursor: 'grab' },
    'cell': { name: '单元格', cursor: 'cell' },
};

const DEFAULT_CUSTOM_APPEARANCE = {
    sidebarColor: '',
    chatBgColor: '',
    inputBgColor: '',
    terminalBgColor: '',
    cursorStyle: 'default',
};

class ThemeManager {
    constructor() {
        this.currentTheme = localStorage.getItem('mimo-theme') || 'midnight-black';
        this.pendingTheme = null;
        this.customAppearance = JSON.parse(localStorage.getItem('mimo-custom-appearance') || JSON.stringify(DEFAULT_CUSTOM_APPEARANCE));
        this._applyTheme(this.currentTheme);
        this._applyCustomAppearance();
        this._applyCursor();
    }

    getTheme(id) {
        return XIAOMI_THEMES[id] || XIAOMI_THEMES['midnight-black'];
    }

    getCurrentTheme() {
        return this.pendingTheme || this.currentTheme;
    }

    getSavedTheme() {
        return this.currentTheme;
    }

    getAllThemes() {
        return Object.entries(XIAOMI_THEMES).map(([id, theme]) => ({ id, ...theme }));
    }

    previewTheme(themeId) {
        this.pendingTheme = themeId;
        this._applyTheme(themeId);
    }

    applyTheme(themeId) {
        this.currentTheme = themeId;
        this.pendingTheme = null;
        localStorage.setItem('mimo-theme', themeId);
        this._applyTheme(themeId);
    }

    cancelPreview() {
        if (this.pendingTheme) {
            this.pendingTheme = null;
            this._applyTheme(this.currentTheme);
            this._applyCustomAppearance();
            this._applyCursor();
        }
    }

    setCustomAppearance(config) {
        this.customAppearance = { ...DEFAULT_CUSTOM_APPEARANCE, ...config };
        localStorage.setItem('mimo-custom-appearance', JSON.stringify(this.customAppearance));
        this._applyCustomAppearance();
        this._applyCursor();
    }

    getCustomAppearance() {
        return this.customAppearance;
    }

    _applyTheme(themeId) {
        if (themeId === 'system') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            const resolvedId = prefersDark ? 'dark' : 'light';
            this._applyThemeVars(resolvedId);
        } else {
            this._applyThemeVars(themeId);
        }
    }

    _applyThemeVars(themeId) {
        const theme = this.getTheme(themeId);
        const root = document.documentElement;
        Object.entries(theme.vars).forEach(([key, value]) => {
            root.style.setProperty(key, value);
        });
    }

    _applyCustomAppearance() {
        const root = document.documentElement;
        const c = this.customAppearance;
        if (c.sidebarColor) root.style.setProperty('--sidebar-bg', c.sidebarColor);
        if (c.chatBgColor) root.style.setProperty('--chat-bg', c.chatBgColor);
        if (c.inputBgColor) root.style.setProperty('--input-bg', c.inputBgColor);
        if (c.terminalBgColor) root.style.setProperty('--terminal-bg', c.terminalBgColor);
    }

    _applyCursor() {
        const style = CURSOR_STYLES[this.customAppearance.cursorStyle] || CURSOR_STYLES.default;
        document.body.style.cursor = style.cursor;
    }

    getCursorStyles() {
        return CURSOR_STYLES;
    }
}

window.themeManager = new ThemeManager();
