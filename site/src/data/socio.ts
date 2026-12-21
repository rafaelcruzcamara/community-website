import missao01Img from "../assets/images/socio/missao-01.jpg";
import missao02Img from "../assets/images/socio/missao-02.jpg";
import missao03Img from "../assets/images/socio/missao-03.jpg";
import missao04Img from "../assets/images/socio/missao-04.jpg";
import missao05Img from "../assets/images/socio/missao-05.jpg";
import pixQrCodeImg from "../assets/images/socio/pix-qrcode.jpg";
import type { CarouselSlideData, PixConfigData } from "../types/content";

export const socioHeader = {
  title: "Seu sim sustenta nossa missão.",
  subtitle: "Torne-se um benfeitor e caminhe conosco na obra de evangelização.",
  lead: "Ao se tornar um benfeitor, você assume um compromisso de amor. A missão se faz com os pés dos que partem, com a oração dos que ficam e as mãos dos que contribuem.",
};

export const socioSlides: CarouselSlideData[] = [
  { id: "socio-1", image: missao01Img, alt: "Frutos da Missão Servos 1" },
  { id: "socio-2", image: missao02Img, alt: "Frutos da Missão Servos 2" },
  { id: "socio-3", image: missao03Img, alt: "Frutos da Missão Servos 3" },
  { id: "socio-4", image: missao04Img, alt: "Frutos da Missão Servos 4" },
  { id: "socio-5", image: missao05Img, alt: "Frutos da Missão Servos 5" },
];

export const socioPix: PixConfigData = {
  title: "Doação Rápida via PIX",
  description:
    "Use o QR Code ou copie a chave abaixo para contribuir com qualquer valor.",
  keyLabel: "Chave CNPJ",
  keyValue: "20.763.459/0001-54",
  beneficiary: "Favorecido: Missão Servos do Espírito Santo",
  qrImage: pixQrCodeImg,
  qrAlt: "QR Code Pix da Missão Servos do Espírito Santo",
};

export const socioPillarsHeader = {
  title: "O que o seu sim sustenta",
  subtitle: "Cada gesto concreto alcança vidas reais.",
};

export const socioPillars = [
  {
    title: "Evangelização e Retiros",
    description:
      "Acolhida de jovens, famílias e comunidades em encontros de oração, formações e experiências profundas com Deus.",
  },
  {
    title: "Casa de Missão",
    description:
      "Manutenção da Chácara São José, da capela e dos espaços comunitários abertos durante todo o ano.",
  },
  {
    title: "Vida Missionária",
    description:
      "Sustento diário daqueles que doam tempo e vida em tempo integral para que o Carisma alcance cada vez mais pessoas.",
  },
];

export const socioForm = {
  title: "Cadastro de Benfeitor",
  subtitle:
    "Preencha seus dados para nossa equipe entrar em contato e caminhar com você nesta missão.",
  action: "https://formsubmit.co/ins.servos@gmail.com",
  nextUrl: "https://servosdoespiritosanto.com",
  subject: "Novo Benfeitor Cadastrado!",
  disclaimer:
    "Os dados deste formulário são enviados pelo serviço FormSubmit à equipe da missão para contato sobre seu cadastro de benfeitor. O envio não realiza uma doação.",
  submitLabel: "Enviar cadastro",
};
