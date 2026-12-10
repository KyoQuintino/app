const BASE = "https://raw.githubusercontent.com/KyoQuintino/Capas-de-E-book/main/";

const covers: Array<[string, string[]]> = [
  ["10 Sucos.jpg", ["10 sucos"]],
  ["100-sucos-medicinas.jpg", ["100 sucos", "100 sucos medicinais"]],
  ["101-sucos-detox-cover.jpg", ["101 sucos", "101 sucos detox", "sucos detox"]],
  ["21-dias.jpg", ["21 dias"]],
  ["40-dias.jpg", ["40 dias"]],
  ["A-Biblia-que-voce-nao-leu.jpg", ["a biblia que voce nao leu", "biblia que voce nao leu"]],
  ["A-arte-da-guerra-Nicolau.jpg", ["a arte da guerra nicolau", "arte da guerra nicolau"]],
  ["A-arte-da-guerra-sun-tzu.jpg", ["a arte da guerra sun tzu", "arte da guerra sun tzu"]],
  ["A-tríade-do-tempo.jpg", ["a triade do tempo", "triade do tempo"]],
  ["Armadura-de-deus.jpg", ["armadura de deus"]],
  ["As-7-Leis-Espirituais.jpg", ["as 7 leis espirituais", "7 leis espirituais"]],
  ["Foco.jpg", ["foco"]],
  ["Lei-da-atração.jpg", ["lei da atracao"]],
  ["Mindset.jpg", ["mindset"]],
  ["Nunca-pare-de-aprender.jpg", ["nunca pare de aprender"]],
  ["O-código-secreto.jpg", ["o codigo secreto", "codigo secreto"]],
  ["Os-Pré-Sócrates.jpg", ["os pre socrates", "pre socrates"]],
  ["Você-pode-curar-sua-vida.jpg", ["voce pode curar sua vida"]],
  ["antimedo.jpg", ["antimedo", "anti medo"]],
  ["como-fazer-amigos-e-influenciar.jpg", ["como fazer amigos e influenciar"]],
  ["forcas-para-recomecar.jpg", ["forca para recomecar", "forcas para recomecar"]],
  ["liderança-com-propósito.jpg", ["lideranca com proposito"]],
  ["limite-zero.jpg", ["limite zero"]],
  ["mais-esperto-que-o-diabo.jpg", ["mais esperto que o diabo"]],
  ["mentes-brilhantes.jpg", ["mentes brilhantes"]],
  ["o-poder-da-oração.jpg", ["o poder da oracao"]],
  ["os 5 Princípios.jpg", ["os 5 principios"]],
  ["parábolas-de-Jesus.jpg", ["parabolas de jesus"]],
  ["pnl-cover-q70.jpg", ["pnl", "programacao neurolinguistica"]],
  ["sai-do-caixao.jpg", ["sai do caixao"]],
  ["salmos-capa.jpg", ["salmos"]],
  ["viver-em-paz-para-morrer-em-paz.jpg", ["viver em paz para morrer em paz"]],
];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function getEbookCover(title: string, currentCover?: string) {
  const normalizedTitle = normalize(title);
  if (normalizedTitle === normalize("A Paz do Diabo")) {
    return "/covers/a-paz-do-diabo.webp";
  }
  const match = covers.find(([, aliases]) =>
    aliases.some((alias) => {
      const normalizedAlias = normalize(alias);
      return normalizedTitle === normalizedAlias ||
        normalizedTitle.includes(normalizedAlias) ||
        normalizedAlias.includes(normalizedTitle);
    }),
  );
  return currentCover || (match ? BASE + encodeURI(match[0]).replace(/#/g, "%23") : "");
}
