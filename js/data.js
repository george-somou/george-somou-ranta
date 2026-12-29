/**
 * Données de démonstration (Mode Fallback Local)
 * Utilisées automatiquement lorsque Supabase n'est pas encore configuré.
 */
const FALLBACK_DATA = {
  products: [
    {
      id: "prod-1",
      title: "PC Portable Professionnel HP EliteBook",
      category: "Matériel",
      price: 6500000,
      description: "Intel Core i5, 16 Go RAM, 512 Go SSD NVMe. Idéal pour développeurs et entreprises.",
      image_url: "",
      created_at: new Date().toISOString()
    },
    {
      id: "prod-2",
      title: "Pack Audit QA & Tests Automatisés",
      category: "Digital",
      price: 2500000,
      description: "Mise en place de tests Selenium, JMeter et Postman pour sécuriser vos applications web.",
      image_url: "",
      created_at: new Date().toISOString()
    },
    {
      id: "prod-3",
      title: "Bannière Promo Entreprise (1 Mois)",
      category: "Promo Entreprise",
      price: 1200000,
      description: "Mettez en avant vos produits ou services directement sur la vitrine et le réseau de George SOMOU.",
      image_url: "",
      created_at: new Date().toISOString()
    },
    {
      id: "prod-4",
      title: "Serveur Ubuntu & Monitoring ELK",
      category: "Digital",
      price: 3500000,
      description: "Déploiement complet d'infrastructure Linux Ubuntu avec centralisation des logs ELK Stack.",
      image_url: "",
      created_at: new Date().toISOString()
    }
  ],

  friends_cv: [
    {
      id: "friend-1",
      name: "Mamadou Diallo",
      role: "Développeur Fullstack & Cloud",
      photo_url: "",
      cv_url: "assets/cv-george.pdf",
      created_at: new Date().toISOString()
    },
    {
      id: "friend-2",
      name: "Aïssatou Bah",
      role: "UI/UX Designer & Product Manager",
      photo_url: "",
      cv_url: "assets/cv-george.pdf",
      created_at: new Date().toISOString()
    },
    {
      id: "friend-3",
      name: "Ibrahima Camara",
      role: "Ingénieur Réseaux & Cybersécurité",
      photo_url: "",
      cv_url: "assets/cv-george.pdf",
      created_at: new Date().toISOString()
    }
  ],

  promotions: [
    {
      id: "promo-1",
      title: "Nèmèya — Plateforme de Livraison",
      category: "Application",
      description: "Commandez vos repas et faites-vous livrer rapidement à Conakry grâce à l'écosystème Nèmèya.",
      image_url: "",
      links: [
        { label: "App Client", url: "https://example.com/client" },
        { label: "App Livreur", url: "https://example.com/livreur" },
        { label: "Portail Restaurant", url: "https://example.com/restaurant" }
      ],
      created_at: new Date().toISOString()
    },
    {
      id: "promo-2",
      title: "Conakry Froid & Climatisation",
      category: "Froid",
      description: "Installation, entretien et dépannage rapide de climatiseurs et chambres froides pour entreprises.",
      image_url: "",
      links: [
        { label: "WhatsApp", url: "https://wa.me/224620000000" }
      ],
      created_at: new Date().toISOString()
    }
  ]
};
