export type JourneyTier = 'hokage' | 'construtor' | 'pioneiro';
export type CurrencyCode = 'PI' | 'BRL' | 'USD' | 'EUR';
export type BadgeTheme = 'dark' | 'light';
export type WalletErrorCode =
  | 'OK'
  | 'SECRET_KEY_DETECTED'
  | 'INVALID_PREFIX'
  | 'INVALID_LENGTH'
  | 'INVALID_CHECKSUM';

export interface HokageApiEnvelope<T> {
  ok: true;
  api_version: 'v1';
  code: string;
  data: T;
}

export interface PassportProduct {
  title: string;
  price: string | null;
  price_pi: number | string | null;
  price_fiat: string | null;
  badge: string | null;
  link: string | null;
  cta: string | null;
  description: string | null;
  image_url: string | null;
}

export interface PassportSocials {
  whatsapp_url: string | null;
  youtube_url: string | null;
  twitter_url: string | null;
  instagram_url: string | null;
}

export interface Passport {
  username: string;
  handle: string;
  profile_url: string;
  journey_tier: JourneyTier;
  level_name: string;
  reputation_score: number;
  bio: string | null;
  avatar_url: string | null;
  avatar_image_url: string | null;
  wallet_address: string | null;
  map_of_pi_url: string | null;
  socials: PassportSocials;
  products: PassportProduct[];
  auth_provider: string;
  is_pi_verified: boolean;
  updated_at: string | null;
}

export interface PassportQueryOptions {
  includeAvatar?: boolean;
  excludeSocials?: string | string[];
  excludeCommunityLinks?: boolean;
}

export interface ListPassportsOptions extends PassportQueryOptions {
  limit?: number;
  offset?: number;
  tier?: JourneyTier;
  hasMapOfPi?: boolean;
}

export interface PassportListResponse {
  items: Passport[];
  meta: {
    count: number;
    total: number;
    limit: number;
    offset: number;
  };
}

export interface VilaAd {
  id: string;
  title: string;
  description: string | null;
  category: string;
  plan_tier: string;
  country_code: string;
  payment_modes: string;
  item_price: number | string | null;
  item_currency: string;
  link_url: string | null;
  image_url: string | null;
  author: {
    handle: string;
    name: string;
    passport_url: string;
  };
  created_at: string;
}

export interface VilaListFilters {
  limit?: number;
  offset?: number;
  country?: string;
  category?: string;
  payment?: string;
  plan?: string;
  q?: string;
}

export interface WalletValidationResult {
  valid: boolean;
  is_secret_key: boolean;
  error_code: WalletErrorCode;
  reason: string;
  address: string;
  deprecation_warning?: string;
}

export interface PiPriceResult {
  asset: 'PI';
  currency: string;
  price: number | null;
  price_usd: number | null;
  change_24h: number | null;
  source: string;
  cached: boolean;
  stale?: boolean;
  updated_at: string;
}

export interface ConvertPriceOptions {
  amount: number;
  from?: CurrencyCode;
  to?: CurrencyCode;
}

export interface ConvertPriceResult {
  ok: true;
  amount: number;
  from: CurrencyCode;
  to: CurrencyCode;
  converted_amount: number;
  rate: number;
  pi_price_brl?: number | null;
  pi_price_usd?: number | null;
  pi_price_in_fiat: number;
  fiat_currency: 'BRL' | 'USD' | 'EUR';
  source: string;
  cached: boolean;
  updated_at: string;
}

export interface EcosystemStats {
  passaportes_ativos: number;
  anuncios_vila_ativos: number;
  monte_hokage_membros: number;
  updated_at: string;
}

export interface HokageClientConfig {
  baseUrl?: string;
  appName?: string;
  fetch?: typeof fetch;
}

export interface HokageClient {
  readonly version: string;
  getBaseUrl(): string;
  setBaseUrl(url: string): void;
  setAppName(name: string): void;
  health(): Promise<HokageApiEnvelope<Record<string, unknown>>>;
  getPassport(username: string, options?: PassportQueryOptions): Promise<Passport>;
  listPassports(options?: ListPassportsOptions): Promise<PassportListResponse>;
  getMonteHokage(options?: { limit?: number; includeAvatar?: boolean }): Promise<{
    title: string;
    subtitle: string;
    leaders: Passport[];
    meta: { count: number };
  }>;
  listVila(filters?: VilaListFilters): Promise<{
    items: VilaAd[];
    meta: { count: number; limit: number; offset: number };
  }>;
  validateWallet(address: string, options?: { method?: 'POST' | 'GET' }): Promise<WalletValidationResult>;
  getPiPrice(currency?: 'BRL' | 'USD' | 'EUR' | string): Promise<PiPriceResult>;
  convertPrice(options: ConvertPriceOptions): Promise<ConvertPriceResult>;
  getAvatarUrl(username: string): string;
  getBadgeUrl(username: string, options?: { theme?: BadgeTheme; label?: string }): string;
  getOpenApiSpec(): Promise<Record<string, unknown>>;
  getStats(): Promise<EcosystemStats>;
}

export declare function createHokageClient(config?: HokageClientConfig): HokageClient;
export declare const HokageSDK: HokageClient;
export default HokageSDK;
