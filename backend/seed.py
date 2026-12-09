"""Seed idempotente da loja: catálogo, depoimentos e configurações.

Uso: cd /app/backend && python seed.py
Nunca dá drop em coleções — insere apenas quando a coleção está vazia;
editar itens existentes é trabalho do Painel (ou de uma edição manual).
"""

import asyncio
from datetime import datetime, timezone
from uuid import uuid4

from lib.db import db, ensure_indexes

S = "https://static.prod-images.emergentagent.com/jobs/4601d547-2135-4ee4-ae49-703f2dfb8a86/images"

COVERS = {
    "dragao": f"{S}/3155c4745e4b56db615c215f3cee016eb22c885a5ba522e33e7782995cc197bf.jpeg",
    "floresta": f"{S}/c0716ceb677d3d0afcd15c95073eab3c4af53961ea3ed2cb22dccc8b574a4e3f.jpeg",
    "boa_noite": f"{S}/53628a70eb51716b20a2f3aed9c9ebf795f1e5db503e7b8e689a6bb6d457a418.jpeg",
    "miguel": f"{S}/fc1c6606bcca5e8212fb10d299cd70b358b29480e1196760ba43d58114f74a23.jpeg",
    "estrelas": f"{S}/f4cec58ec6bed6986005b17b20c9587d6f102a973817a8a42fb7d555b999c194.jpeg",
    "vovo": f"{S}/26c159c7a56992d1b76e688b91d0dda749685dc3e7ccc445244c2492065ecc0d.jpeg",
    "irmaos": f"{S}/117ef6946c0417ca03a21caf029eb7ea084bb5dd651791ffa1ae15ed70948e81.jpeg",
    "guardiao": f"{S}/b76adcc9de63f81e8ec48ef41fb494605ee69b070e03486e088f4ddd10745bc6.jpeg",
    "emocoes": f"{S}/e572f39ac82ef73a1a67364e41a33ead58748fc83ee009eba53997f8e8bddf44.jpeg",
    "rotinas": f"{S}/6bfc091669791a0bf9cc45a599e15af8e4399782c944f73a28e52791d1b112f1.jpeg",
}


def _ebook(**kwargs) -> dict:
    base = {
        "id": str(uuid4()),
        "author": "E-book para toda família",
        "age_range": "",
        "synopsis": "",
        "description": "",
        "pages": 32,
        "file_format": "PDF + ePub",
        "cover_url": "",
        "hotmart_url": "",
        "featured": False,
        "views": 0,
        "clicks": 0,
        "created_at": datetime.now(timezone.utc),
    }
    base.update(kwargs)
    return base


EBOOKS = [
    _ebook(
        title="O Pequeno Dragão Curioso",
        author="Sofia Andrade",
        category="Infantil (0-5)",
        age_range="0 a 5 anos",
        pages=24,
        price=19.90,
        cover_url=COVERS["dragao"],
        featured=True,
        synopsis="O dragãozinho Faísca tem uma pergunta para cada coisa: por que o céu é azul? Para onde vão as borboletas à noite? Uma história leve sobre curiosidade para ler em voz alta com os menores da casa.",
        description="Faísca acorda todos os dias com uma novidade na cabeça. Nesta aventura ilustrada, ele descobre que fazer perguntas é o primeiro passo para aprender tudo o que o mundo tem de bonito. Com frases curtas e ilustrações cheias de detalhes, é perfeito para a hora da soneca ou da história antes de dormir. Inclui guia de conversa para os pais no final do livro.",
    ),
    _ebook(
        title="A Floresta dos Sonhos Coloridos",
        author="Aline Prado",
        category="Infantil (0-5)",
        age_range="3 a 6 anos",
        pages=28,
        price=24.90,
        cover_url=COVERS["floresta"],
        synopsis="Toda noite, a corujinha Luna acende os vagalumes da floresta para colorir os sonhos de quem está dormindo. Uma história acolhedora sobre imaginação e calma.",
        description="Quando Luna percebe que um filhote de raposa não consegue sonhar, ela parte em uma jornada suave pela floresta para encontrar a cor que falta. Um convite à respiração calma e ao afago antes de dormir, com ilustrações em aquarela que viram um jogo de 'encontre a cor' a cada página.",
    ),
    _ebook(
        title="Boa Noite, Planeta",
        author="Miguel Torres",
        category="Infantil (0-5)",
        age_range="0 a 5 anos",
        pages=20,
        price=24.90,
        cover_url=COVERS["boa_noite"],
        synopsis="O planeta Terra também precisa dormir. Um ritual de boa noite que acolhe, acalma e prepara as crianças para o sono com ternura.",
        description="Página a página, o mundo se despede: o mar desacelera, as flores fecham as pétalas e a lua cobre tudo com seu cobertor de prata. Um livro-ritual para famílias que querem transformar a hora de dormir em um momento de carinho — inclui sugestões de rotina de sono assinadas por especialistas em sono infantil.",
    ),
    _ebook(
        title="Miguel e o Fundo do Mar",
        author="Rafaela Nunes",
        category="Contos (6-10)",
        age_range="6 a 10 anos",
        pages=40,
        price=29.90,
        cover_url=COVERS["miguel"],
        featured=True,
        synopsis="Miguel ganha um capacete mágico de mergulho e desce, desce, desce... até encontrar uma tartaruga que guarda segredos dos oceanos. Uma aventura sobre coragem e amizade.",
        description="Quando a tartaruga Neve pede ajuda para achar o próprio caminho de casa, Miguel descobre que o fundo do mar é cheio de amigos possíveis. Um conto de aventura com capítulos curtinhos, perfeito para quem está migrando dos livros ilustrados para as primeiras leituras solo. Ao final, fichas ilustradas de criaturas marinhas reais.",
    ),
    _ebook(
        title="A Menina que Falava com Estrelas",
        author="Camila Farias",
        category="Contos (6-10)",
        age_range="7 a 10 anos",
        pages=36,
        price=29.90,
        cover_url=COVERS["estrelas"],
        synopsis="Toda noite, Alice sobe no telhado do prédio para conversar com as estrelas. Até a noite em que uma delas responde: 'Nós é que precisamos de você, Alice.'",
        description="As estrelas contam a Alice que estão perdendo o brilho porque as crianças da cidade pararam de olhar para o céu. Para reacendê-las, Alice precisa lembrar seus sonhos mais bonitos e espalhá-los pela vizinhança. Um conto poético sobre imaginação, vizinhança e o poder de sonhar em conjunto — com projeto de 'noite de estrelas' para a família realizar.",
    ),
    _ebook(
        title="O Tesouro da Vovó Lia",
        author="Bernardo Lima",
        category="Valores & Família",
        age_range="5 a 9 anos",
        pages=32,
        price=27.90,
        cover_url=COVERS["vovo"],
        synopsis="No baú da vovó Lia não há ouro nem joias: há cartas, fotos e histórias. Um livro sobre memória afetiva e o valor das nossas origens.",
        description="Quando Tomasinho encontra o baú empoeirado do sótão, a vovó Lia transforma cada objeto em uma história de família: o bilhete do primeiro encontro do vovô, a foto da festa junina de 1970, o vestido de bordar da bisavó. Uma celebração da memória afetiva que termina com um projeto real: montar o próprio 'baú de histórias' da sua família.",
    ),
    _ebook(
        title="Irmãos de Aventura: O Mapa Perdido",
        author="Diego Sarmento",
        category="Aventuras Juvenis",
        age_range="8 a 12 anos",
        pages=56,
        price=34.90,
        cover_url=COVERS["irmaos"],
        featured=True,
        synopsis="Duda e Theo acham um mapa rasgado no quintal da casa nova. Cada pedaço leva a um enigma — e a um segredo que a família guardava há cinquenta anos.",
        description="Mudar de cidade já é uma aventura; encontrar um mapa misterioso no quintal é outra coisa. Irmãos que vivem brigando precisam aprender a trabalhar juntos para decifrar códigos, seguir pistas e desvendar o segredo escondido pela família que morou ali décadas atrás. Capitões curtinhos com cliffhangers deliciosos para leitura em voz alta ou em paralelo.",
    ),
    _ebook(
        title="O Guardião das Histórias",
        author="Sofia Andrade",
        category="Aventuras Juvenis",
        age_range="10 a 14 anos",
        pages=64,
        price=34.90,
        cover_url=COVERS["guardiao"],
        synopsis="Ben não gostava de ler — até a noite em que um livro o chamou pelo nome. Agora ele é o novo Guardião, e precisa salvar as histórias de estarem apagando.",
        description="Toda vez que uma história é esquecida, ela desaparece do mundo. Ben, o menino que trocava livros por videogame, é escolhido pelo último Guardião para atravessar a Biblioteca Infinita e devolver às histórias o seu fim — e o seu começo. Fantasia envolvente sobre o poder da leitura, com um plot twist final que faz o leitor querer reler tudo.",
    ),
    _ebook(
        title="Como Falar sobre Emoções com Seu Filho",
        author="Dra. Helena Vaz",
        category="Guia para Pais",
        age_range="Adultos",
        pages=72,
        price=39.90,
        cover_url=COVERS["emocoes"],
        featured=True,
        synopsis="Guia prático e acolhedor com diálogos-modelo, jogos e frases-guia para transformar birras e tristezas em conversas que aproximam.",
        description="Baseado em psicologia do desenvolvimento, este guia ensina o método E-C-L-A (Escutar, Confirmar, Limitar, Acolher) para conversas emocionais em qualquer idade: dos 2 aos 12 anos. Com 30 diálogos prontos para situações reais — birra no mercado, medo do escuro, ciúme do irmão novo, perda do bichinho — e um caderno de exercícios para os pais se conhecerem melhor também.",
    ),
    _ebook(
        title="Rotinas que Aproximam: Leitura em Família",
        author="Equipe Estante da Família",
        category="Guia para Pais",
        age_range="Adultos",
        pages=58,
        price=39.90,
        cover_url=COVERS["rotinas"],
        synopsis="Um manual para transformar 15 minutos por dia em laço para a vida: como criar (e manter!) a tradição da história em família.",
        description="Por onde começar quando ninguém tem tempo? Este guia mostra como encaixar a leitura na rotina real de famílias brasileiras: manhãs corridas, telas em casa, finais de semana cheios. Com planilhas de acompanhamento, 52 ideias de temas semanais e um clube de leitura familiar passo a passo para um ano inteiro.",
    ),
]

TESTIMONIALS = [
    {
        "name": "Mariana S.",
        "role": "Mãe da Ana Beatriz (4 anos)",
        "city": "São Paulo, SP",
        "rating": 5,
        "text": "Compramos 'O Pequeno Dragão Curioso' na terça e na quarta já era o livro preferido da minha filha. Chegou por e-mail em segundos, abri no tablet e li na hora da soneca. Virou nosso ritual.",
    },
    {
        "name": "Rafael e Júlia",
        "role": "Pais da Alice (6 anos)",
        "city": "Curitiba, PR",
        "rating": 5,
        "text": "A Alice atravessou uma fase de muito medo de escuro, e o livro da Luna (A Floresta dos Sonhos Coloridos) ajudou demais. Ler junto virou o melhor momento do dia — nosso e dela.",
    },
    {
        "name": "Fernanda C.",
        "role": "Professora do 3º ano",
        "city": "Salvador, BA",
        "rating": 5,
        "text": "Usei 'Miguel e o Fundo do Mar' com minha turma inteira. Capítulos curtinhos, gancho no fim de cada um — meus alunos pediram mais dias de leitura. O Guia para Pais também recomendo para as famílias da escola.",
    },
    {
        "name": "Lucas M.",
        "role": "Pai do Theo (8 anos)",
        "city": "Rio de Janeiro, RJ",
        "rating": 4,
        "text": "Comprei três títulos de uma vez no Hotmart. O do mapa prendeu meu filho de um jeito que videogame não prende — terminamos em quatro noites e ele quer a continuação.",
    },
    {
        "name": "Patrícia R.",
        "role": "Avó do Miguel (5 anos) e da Cecília (9 anos)",
        "city": "Belo Horizonte, MG",
        "rating": 5,
        "text": "Sou avó de longe, por videochamada. Com os e-books aqui, agora eu leio para os netos toda sexta-feira, mesmo morando em outra cidade. O Tesouro da Vovó Lia me fez chorar, confesso.",
    },
    {
        "name": "Camila e Diego",
        "role": "Pais dos gêmeos Tomás e Vicente (3 anos)",
        "city": "Porto Alegre, RS",
        "rating": 4,
        "text": "Boa Noite, Planeta salvou nossa rotina de sono em casa. Duas crianças pequenas e dois e(em)pregados: os 15 minutos de história viraram sagrados. Só queria mais títulos infantis no catálogo!",
    },
]

VIDEOS = [
    {
        "id": str(uuid4()),
        "title": "Trailer: Coleção Para Toda Família",
        "description": "Conheça os títulos da coleção em um minuto de histórias.",
        "url": "",
        "poster_url": COVERS["dragao"],
    },
    {
        "id": str(uuid4()),
        "title": "Como ler para crianças de 0 a 5 anos",
        "description": "Dicas de mediação de leitura para os primeiros anos.",
        "url": "",
        "poster_url": COVERS["floresta"],
    },
    {
        "id": str(uuid4()),
        "title": "Ritual de boa noite com histórias",
        "description": "Transforme a hora de dormir em momento de conexão.",
        "url": "",
        "poster_url": COVERS["boa_noite"],
    },
]

SETTINGS = {
    "id": "site",
    "banner_enabled": True,
    "banner_text": "Acesso imediato: seus e-books chegam por e-mail em segundos — com garantia incondicional de 7 dias.",
    "whatsapp": "",
    "email": "contato@ebookparatodafamilia.com.br",
    "instagram": "",
    "videos": VIDEOS,
}


async def main() -> None:
    await ensure_indexes()

    if await db.ebooks.count_documents({}) == 0:
        await db.ebooks.insert_many(EBOOKS)
        print(f"ebooks: {len(EBOOKS)} inseridos")
    else:
        print("ebooks: coleção já possui dados, pulando")

    await db.settings.update_one({"id": "site"}, {"$setOnInsert": SETTINGS}, upsert=True)
    print("settings: garante o documento 'site'")

    if await db.testimonials.count_documents({}) == 0:
        docs = [{**t, "id": str(uuid4()), "verified": True, "created_at": datetime.now(timezone.utc)} for t in TESTIMONIALS]
        await db.testimonials.insert_many(docs)
        print(f"testimonials: {len(docs)} inseridos")
    else:
        print("testimonials: coleção já possui dados, pulando")


if __name__ == "__main__":
    asyncio.run(main())
