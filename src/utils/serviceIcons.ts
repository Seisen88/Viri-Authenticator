const SERVICE_DOMAINS: Record<string, string> = {
  google: 'google.com',
  gmail: 'google.com',
  github: 'github.com',
  gitlab: 'gitlab.com',
  bitbucket: 'bitbucket.org',
  microsoft: 'microsoft.com',
  azure: 'azure.microsoft.com',
  outlook: 'outlook.com',
  discord: 'discord.com',
  twitter: 'twitter.com',
  x: 'x.com',
  facebook: 'facebook.com',
  instagram: 'instagram.com',
  amazon: 'amazon.com',
  aws: 'aws.amazon.com',
  apple: 'apple.com',
  icloud: 'icloud.com',
  dropbox: 'dropbox.com',
  slack: 'slack.com',
  stripe: 'stripe.com',
  twitch: 'twitch.tv',
  steam: 'store.steampowered.com',
  cloudflare: 'cloudflare.com',
  vercel: 'vercel.com',
  netlify: 'netlify.com',
  heroku: 'heroku.com',
  digitalocean: 'digitalocean.com',
  npm: 'npmjs.com',
  paypal: 'paypal.com',
  coinbase: 'coinbase.com',
  binance: 'binance.com',
  kraken: 'kraken.com',
  linkedin: 'linkedin.com',
  reddit: 'reddit.com',
  pinterest: 'pinterest.com',
  snapchat: 'snapchat.com',
  tiktok: 'tiktok.com',
  spotify: 'spotify.com',
  netflix: 'netflix.com',
  adobe: 'adobe.com',
  samsung: 'samsung.com',
  yahoo: 'yahoo.com',
  proton: 'proton.me',
  bitwarden: 'bitwarden.com',
  lastpass: 'lastpass.com',
  onepassword: '1password.com',
  dashlane: 'dashlane.com',
};

const SERVICE_COLORS: Record<string, string> = {
  google: '#4285F4',
  gmail: '#EA4335',
  github: '#6e5494',
  gitlab: '#FC6D26',
  bitbucket: '#0052CC',
  microsoft: '#0078D4',
  azure: '#0078D4',
  outlook: '#0078D4',
  discord: '#5865F2',
  twitter: '#1DA1F2',
  x: '#000000',
  facebook: '#1877F2',
  instagram: '#E1306C',
  amazon: '#FF9900',
  aws: '#FF9900',
  apple: '#555555',
  icloud: '#3693F3',
  dropbox: '#0061FF',
  slack: '#4A154B',
  stripe: '#635BFF',
  twitch: '#9146FF',
  steam: '#1b2838',
  cloudflare: '#F38020',
  vercel: '#000000',
  netlify: '#00C7B7',
  heroku: '#430098',
  digitalocean: '#0080FF',
  npm: '#CB3837',
  paypal: '#003087',
  coinbase: '#0052FF',
  binance: '#F3BA2F',
  kraken: '#5741D9',
  linkedin: '#0A66C2',
  reddit: '#FF4500',
  pinterest: '#E60023',
  snapchat: '#FFFC00',
  tiktok: '#010101',
  spotify: '#1DB954',
  netflix: '#E50914',
  adobe: '#FF0000',
  samsung: '#1428A0',
  yahoo: '#6001D2',
  proton: '#6D4AFF',
  bitwarden: '#175DDC',
  lastpass: '#D32D27',
  onepassword: '#1A8CFF',
  dashlane: '#0F0F0F',
};

const FALLBACK_COLORS = [
  '#6366F1', '#8B5CF6', '#EC4899', '#F59E0B',
  '#10B981', '#3B82F6', '#EF4444', '#14B8A6',
];

export function getServiceColor(issuer: string): string {
  const key = issuer.toLowerCase().replace(/[^a-z0-9]/g, '');

  for (const [service, color] of Object.entries(SERVICE_COLORS)) {
    if (key.includes(service) || service.includes(key)) {
      return color;
    }
  }

  // Deterministic fallback color from issuer name
  let hash = 0;
  for (let i = 0; i < issuer.length; i++) {
    hash = issuer.charCodeAt(i) + ((hash << 5) - hash);
  }
  return FALLBACK_COLORS[Math.abs(hash) % FALLBACK_COLORS.length];
}

export function getServiceLogoUrl(issuer: string): string {
  const key = issuer.toLowerCase().replace(/[^a-z0-9]/g, '');
  let domain: string | undefined;

  for (const [service, d] of Object.entries(SERVICE_DOMAINS)) {
    if (key.includes(service) || service.includes(key)) {
      domain = d;
      break;
    }
  }

  if (!domain) {
    // Best-guess domain from issuer name
    domain = `${issuer.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9.-]/g, '')}.com`;
  }

  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}

export function getServiceInitials(issuer: string): string {
  const words = issuer.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return issuer.slice(0, 2).toUpperCase();
}
