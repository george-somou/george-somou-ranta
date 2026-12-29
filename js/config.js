/**
 * Configuration globale de l'application (Supabase & WhatsApp)
 * Remplacez les valeurs ci-dessous par vos propres clés Supabase.
 * Si les clés restent par défaut, l'application bascule automatiquement en mode fallback local (js/data.js).
 */
const CONFIG = {
  // URL de votre projet Supabase (ex: "https://dheejnkedmnmucovusee.supabase.co")
  SUPABASE_URL: "https://dheejnkedmnmucovusee.supabase.co",

  // Clé publique anonyme (anon key) de votre projet Supabase
  SUPABASE_ANON_KEY: "sb_publishable_GuZ9FbPXDw2pLuM8zHfpFw_Seu_hN_W",

  // Nom du bucket Supabase Storage pour les images produits et CV/photos d'amis
  STORAGE_BUCKET: "product-images",

  // Numéro WhatsApp pour la réception des commandes et demandes de promo (format international sans +)
  WHATSAPP_NUMBER: "224628392678",

  // Liens des réseaux sociaux officiels
  SOCIAL_LINKS: {
    youtube: "https://www.youtube.com/@Granta2001",
    facebook: "https://www.facebook.com/george.somou.9",
    whatsapp: "https://wa.me/224628392678",
    github: "https://github.com/george-somou",
    linkedin: "https://linkedin.com/in/"
  }
};
