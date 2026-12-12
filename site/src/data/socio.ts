import missao01Img from "../assets/images/socio/missao-01.jpg";
import missao02Img from "../assets/images/socio/missao-02.jpg";
import missao03Img from "../assets/images/socio/missao-03.jpg";
import missao04Img from "../assets/images/socio/missao-04.jpg";
import missao05Img from "../assets/images/socio/missao-05.jpg";
import pixQrCodeImg from "../assets/images/socio/pix-qrcode.jpg";
import type { CarouselSlideData, PixConfigData } from "../types/content";

export const socioHeader = {
  kicker: "Sustente a Obra",
  titlePrefix: "Seu",
  highlight: "sim",
  titleSuffix: "sustenta nossa missão.",
  subtitle:
    "Ao se tornar um benfeitor, você assume um compromisso de amor. A missão se faz com os pés dos que partem, com a oração dos que ficam e as mãos dos que contribuem.",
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

export const socioForm = {
  title: "Cadastro de Benfeitor",
  description:
    "Preencha seus dados para nossa equipe entrar em contato e caminhar com você nesta missão.",
  action: "https://formsubmit.co/ins.servos@gmail.com",
  nextUrl: "https://servosdoespiritosanto.com",
  subject: "Novo Benfeitor Cadastrado!",
  disclaimer:
    "Os dados deste formulário são enviados pelo serviço FormSubmit à equipe da missão para contato sobre seu cadastro de benfeitor. O envio não realiza uma doação.",
  submitLabel: "Enviar cadastro",
};
