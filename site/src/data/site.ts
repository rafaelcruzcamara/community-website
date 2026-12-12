import type { SocialLinkData } from "../types/content";

export const siteConfig = {
  name: "Missão Servos do Espírito Santo",
  shortName: "Missão Servos",
  brandMark: "mises.",
  tagline:
    "Anunciar o evangelho com alegria para que Cristo seja tudo em todos.",
  motto: "Deus provê Deus Proverá.",
  defaultDescription:
    "Conheça a Missão Servos do Espírito Santo, sua história, frentes de evangelização, eventos e formas de participar.",
  defaultOgImage: "/media/og/og-banner.jpg",
  favicon: "/media/og/favicon.png",
  contact: {
    whatsappNumber: "(65) 99223-7716",
    whatsappUrl: "https://wa.me/5565992237716",
    email: "missaoservosdoespiritosanto@gmail.com",
    emailUrl: "mailto:missaoservosdoespiritosanto@gmail.com",
    addressTitle: "Chácara São José - Santana",
    addressCity: "Nossa Senhora do Livramento - MT",
    addressShortCity: "N. S. do Livramento - MT",
    mapsUrl:
      "https://google.com/maps/place/Missão+Servos+do+Espírito+Santo/@-15.7810688,-56.3707904,28104m/data=!3m1!1e3!4m6!3m5!1s0x939c577ba26a0a8b:0xd16c11e8058ae2aa!8m2!3d-15.7848115!4d-56.3753373!16s%2Fg%2F11fxwq9ntx?entry=ttu",
    mapsShortUrl: "https://maps.app.goo.gl/YXsdRa7MU31FSX6W7",
  },
  socialLinks: [
    {
      href: "https://www.instagram.com/missaoservosdoespiritosanto/",
      icon: "fa-brands fa-instagram",
      label: "Instagram",
      className: "instagram",
    },
    {
      href: "https://www.facebook.com/missaoservosdoespiritosanto",
      icon: "fa-brands fa-facebook-f",
      label: "Facebook",
      className: "facebook",
    },
    {
      href: "https://www.youtube.com/c/missaoservosdoespiritosanto",
      icon: "fa-brands fa-youtube",
      label: "YouTube",
      className: "youtube",
    },
    {
      href: "https://maps.app.goo.gl/YXsdRa7MU31FSX6W7",
      icon: "fa-solid fa-location-dot",
      label: "Nossa Casa",
      className: "location",
    },
  ] satisfies SocialLinkData[],
};
