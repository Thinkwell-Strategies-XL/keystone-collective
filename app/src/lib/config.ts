// Supabase connection. The publishable key is safe to be public: the database rules decide
// what each visitor can see and do. Set EXPO_PUBLIC_* in .env to point at another project.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://jqkdwqviptqxjelxhrfs.supabase.co';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_wue82M6IPmvxIYu0nN7H9w_OWCSwewq';
export const SUPPORT_EMAIL = 'support@thinkwellstrategies.com';

// Where the web app lives on the site (matches experiments.baseUrl in app.json).
export const WEB_BASE = '/app';
