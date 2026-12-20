// 공룡 이름으로 배우는 한글: 공룡 자료와 보기를 골라 푸는 문제
import type { ChoiceQuestion } from '../game/choice'
import { shuffle } from '../game/questions'

export interface Dino {
  id: string
  name: string
  fact: string
  /** 그림 출처 (위키미디어 공용, 자유 이용 허락) */
  by: string
  lic: string
  page: string
}

export const DINOS: Dino[] = [
  { id: 'tyranno', name: '티라노사우루스', fact: '이빨이 아주 크고 힘이 세요.', by: 'Steveoc 86', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Tyrannosaurus-rex-Profile-steveoc86_(coloured).png' },
  { id: 'tricera', name: '트리케라톱스', fact: '얼굴에 뿔이 세 개 있어요.', by: 'Connor Ashbridge', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Triceratops_horridus.png' },
  { id: 'stego', name: '스테고사우루스', fact: '등에 커다란 판이 줄지어 있어요.', by: 'Connor Ashbridge', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Stegosaurus_ungulatus.png' },
  { id: 'brachio', name: '브라키오사우루스', fact: '목이 길어서 높은 나뭇잎을 먹어요.', by: 'Charles Nye', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Brachiosaurus_altithorax_side_profile.png' },
  { id: 'veloci', name: '벨로키랍토르', fact: '몸에 깃털이 나 있고 아주 빨라요.', by: 'Fred Wierum', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Velociraptor_Restoration.png' },
  { id: 'ankylo', name: '안킬로사우루스', fact: '꼬리 끝에 단단한 망치가 있어요.', by: 'Emily Willoughby', lic: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Ankylosaurus_magniventris_reconstruction.png' },
  { id: 'parasauro', name: '파라사우롤로푸스', fact: '머리에 긴 볏이 있어요.', by: 'Marco Antonio Pineda', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Parasaurolophus_walkeri_Dinosaur_Park.png' },
  { id: 'spino', name: '스피노사우루스', fact: '등에 커다란 돛이 있어요.', by: 'Gustavo Monroy-Becerril', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Spinosaurus_aegyptiacus.png' },
  { id: 'iguano', name: '이구아노돈', fact: '엄지발톱이 뾰족해요.', by: 'Davide Bonadonna', lic: 'CC BY 4.0', page: 'https://commons.wikimedia.org/wiki/File:Iguanodon_bernissartensis_(Davide_Bonadonna,_cropped).png' },
  { id: 'allo', name: '알로사우루스', fact: '눈 위에 작은 뿔이 있어요.', by: 'Fred Wierum', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Allosaurus_Revised.jpg' },
  { id: 'dilopho', name: '딜로포사우루스', fact: '머리에 볏이 두 개 있어요.', by: 'Tomás Del Coro', lic: 'CC BY-SA 2.0', page: 'https://commons.wikimedia.org/wiki/File:Dilophosaurus_Nong_Nooch_Dinosaur_Valley,_Thailand.jpg' },
  { id: 'diplo', name: '디플로도쿠스', fact: '꼬리가 채찍처럼 길어요.', by: 'Fred Wierum', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Diplodocus_carnegii.jpg' },
  { id: 'carno', name: '카르노타우루스', fact: '황소처럼 뿔이 두 개 있어요.', by: 'Andrey Atuchin', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Carnotaurus_sastrei_Andrey_Atuchin.jpg' },
  { id: 'gigano', name: '기가노토사우루스', fact: '티라노만큼 커다란 사냥꾼이에요.', by: 'Nobu Tamura', lic: 'CC BY 2.5', page: 'https://commons.wikimedia.org/wiki/File:Giganotosaurus_BW.jpg' },
]

export const dinoImg = (id: string) => `./dino/${id}.jpg`
/** 공룡 이름에 나오는 글자들 (틀린 보기로 써요) */
export const dinoSyllables = [...new Set(DINOS.flatMap((d) => [...d.name]))]

export type DinoKind = 'dinoblank' | 'dinoread'
export const isDinoKind = (kind: string): kind is DinoKind => kind === 'dinoblank' || kind === 'dinoread'

function makeBlank(d: Dino): ChoiceQuestion {
  const chars = [...d.name]
  const hole = Math.floor(Math.random() * chars.length)
  const ans = chars[hole]
  return {
    kind: 'dinoblank',
    show: { img: dinoImg(d.id), parts: chars.map((c, i) => (i === hole ? '?' : c)) },
    prompt: '이름에서 빠진 글자는?',
    say: `${d.name}! 빈칸에 들어갈 글자는 무엇일까?`,
    choices: shuffle([ans, ...shuffle(dinoSyllables.filter((c) => c !== ans)).slice(0, 2)]).map((c) => ({ id: c, text: c, name: c })),
    answer: ans,
    reveal: { say: `${d.name}! ${d.fact}` },
  }
}

function makeRead(d: Dino): ChoiceQuestion {
  // 첫 글자가 다른 공룡들: 첫 글자만 읽어도 찾을 수 있어요
  const others: Dino[] = []
  for (const x of shuffle(DINOS)) if (others.length < 2 && ![d, ...others].some((o) => o.name[0] === x.name[0])) others.push(x)
  return {
    kind: 'dinoread',
    show: { text: d.name },
    prompt: '이름을 읽고 공룡을 찾아요',
    say: `이름을 읽고, 맞는 공룡을 찾아요. 첫 글자는 ${d.name[0]}!`,
    choices: shuffle([d, ...others]).map((x) => ({ id: x.id, img: dinoImg(x.id), name: x.name })),
    answer: d.id,
    reveal: { say: `${d.name}! ${d.fact}` },
  }
}

export function makeDinoRound(kind: DinoKind, count: number): ChoiceQuestion[] {
  const order = [...shuffle(DINOS), ...shuffle(DINOS)].slice(0, count)
  return order.map((d) => (kind === 'dinoblank' ? makeBlank(d) : makeRead(d))).filter((q, i, all) => all.findIndex((x) => x.say === q.say && x.answer === q.answer) === i)
}
