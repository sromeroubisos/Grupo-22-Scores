/*
 * Nombres y apellidos comunes de cada país, para inventar planteles que suenen de ahí. Se combinan al azar:
 * nunca salen de un plantel real. Sin bandera (los clubes) o con la de acá, valen los argentinos.
 * Los nombres de pila van de a una palabra: el juego toma como apellido todo lo que sigue.
 */
interface Pool {
    damas: string[];
    caballeros: string[];
    last: string[];
}

const w = (s: string) => s.split(' ');
/** Apellidos con espacios adentro: se separan con coma. */
const c = (s: string) => s.split(', ');

const AR: Pool = {
    damas: w('Sofía Valentina Camila Martina Lucía Agustina Florencia Julieta Micaela Rocío Catalina Milagros Delfina Pilar Victoria Josefina'),
    caballeros: w('Facundo Tomás Joaquín Santiago Matías Nicolás Agustín Lautaro Bautista Ignacio Franco Martín Lucas Pedro Juan Manuel'),
    last: w('Ferreyra Aguirre Bustos Correa Domínguez Ledesma Medina Olivera Quiroga Sosa Vera Zárate Cabral Ojeda Paredes Villalba Funes Arce Luna Peralta Roldán Toledo Britos Godoy'),
};

const POOLS: Record<string, Pool> = {
    ar: AR,
    nl: {
        damas: w('Sanne Fleur Lotte Femke Anouk Marit Roos Iris Noor Esmee Lieke Maud Tess Jasmijn'),
        caballeros: w('Daan Sem Bram Thijs Jasper Ruben Lars Niels Koen Sander Stijn Wouter Joost Pim'),
        last: c('de Vries, Jansen, van den Berg, Bakker, Visser, Smit, Meijer, de Boer, Mulder, Bos, Vos, Peters, Hendriks, van Leeuwen, Dekker, Brouwer, Kuipers, Postma'),
    },
    be: {
        damas: w('Emma Louise Elise Marie Charlotte Julie Lotte Manon Camille Ines Laure Amber Justine Noémie'),
        caballeros: w('Louis Arthur Jules Simon Maxime Thibault Victor Wout Jef Mathis Robbe Gilles Nathan Senne'),
        last: c('Peeters, Janssens, Maes, Jacobs, Mertens, Willems, Claes, Goossens, Wouters, De Smet, Dubois, Lambert, Dupont, Lejeune, Hermans, Michiels, Aerts, Leclercq'),
    },
    de: {
        damas: w('Lena Anna Hannah Lea Johanna Clara Paula Greta Frieda Charlotte Nele Katharina Marie Emilia'),
        caballeros: w('Lukas Jonas Felix Paul Maximilian Moritz Jan Tim Leon Niklas Julian Hannes Philipp Erik'),
        last: w('Müller Schmidt Schneider Fischer Weber Meyer Wagner Becker Schulz Hoffmann Koch Bauer Richter Klein Wolf Neumann Krüger Vogel'),
    },
    au: {
        damas: w('Chloe Olivia Georgia Matilda Ruby Zoe Tahlia Jasmine Harriet Lucy Mia Sienna Abbey Imogen'),
        caballeros: w('Jack Lachlan Cooper Joshua Riley Mitchell Angus Ethan Hamish Declan Tyson Blake Kieran Dylan'),
        last: w('Smith Jones Williams Brown Wilson Taylor Johnson Martin Anderson Thompson Walker Harris Ryan Kelly King Campbell Mitchell Carter'),
    },
    'gb-eng': {
        damas: w('Emily Amelia Grace Isabelle Charlotte Jessica Poppy Alice Eleanor Holly Daisy Rosie Freya Megan'),
        caballeros: w('Harry George Oliver James William Thomas Henry Edward Charlie Alfie Samuel Daniel Toby Rupert'),
        last: w('Smith Taylor Davies Evans Thomas Johnson Roberts Walker Wright Robinson Thompson White Hughes Edwards Green Hall Wood Clarke'),
    },
    es: {
        damas: w('Lucía Carla Paula Marta Laia Nerea Irene Alba Aitana Claudia Ainhoa Beatriz Berta Elena'),
        caballeros: w('Álvaro Pablo Sergio Marc Pau Iker Diego Javier Adrián Gonzalo Oriol Hugo Rodrigo Jaime'),
        last: w('García Martínez López Sánchez Pérez Gómez Ruiz Hernández Moreno Navarro Serra Vidal Ferrer Iglesias Ortega Castillo Prieto Soler'),
    },
    in: {
        damas: w('Priya Anjali Pooja Kavita Neha Sunita Deepika Rekha Meena Shreya Divya Nisha Asha Lakshmi'),
        caballeros: w('Arjun Rahul Vikram Rohit Amit Karan Sanjay Ajay Suresh Nitin Manoj Ravi Anil Vijay'),
        last: w('Singh Kumar Sharma Patel Yadav Verma Reddy Nair Das Gupta Rao Chauhan Thakur Joshi Mishra Naik Pillai Rawat'),
    },
    cn: {
        damas: w('Mei Xiu Yan Jing Fang Ying Hui Juan Lan Xue Ping Qian Na Lin'),
        caballeros: w('Wei Jun Ming Hao Lei Tao Bo Jian Feng Qiang Peng Kai Yong Chao'),
        last: w('Wang Li Zhang Liu Chen Yang Huang Zhao Wu Zhou Xu Sun Ma Zhu Hu Guo He Luo'),
    },
    nz: {
        damas: w('Aroha Hana Isla Charlotte Ella Maia Paige Brooke Holly Tessa Kiri Samantha Neve Georgia'),
        caballeros: w('Liam Nikau Mason Cameron Hunter Tane Callum Fletcher Jacob Finn Wiremu Connor Logan Caleb'),
        last: w('Smith Wilson Williams Brown Taylor Campbell Stewart Walker Robinson Thompson McKenzie Fraser Henare Parata Tamihana Ngata Harris Murray'),
    },
    us: {
        damas: w('Ashley Madison Emily Taylor Abigail Hannah Kayla Lauren Morgan Brooke Sydney Rachel Paige Savannah'),
        caballeros: w('Tyler Brandon Austin Ryan Logan Mason Ethan Jackson Caleb Hunter Connor Noah Justin Chase'),
        last: w('Johnson Williams Miller Davis Garcia Wilson Anderson Moore Jackson Thompson White Lewis Clark Young Allen Baker Nelson Parker'),
    },
    jp: {
        damas: w('Yui Hana Sakura Aoi Misaki Haruka Ayaka Nanami Rin Mei Yuka Akane Kaho Moe'),
        caballeros: w('Haruto Yuto Sota Ren Kaito Takumi Daiki Kenta Ryo Shota Hiroto Yuki Koki Naoki'),
        last: w('Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki Matsumoto Inoue Kimura Hayashi Shimizu'),
    },
    ie: {
        damas: w("Aoife Ciara Niamh Saoirse Róisín Orla Sinéad Caoimhe Gráinne Maeve Clodagh Éabha Laoise Aisling"),
        caballeros: w('Conor Cian Oisín Seán Eoin Darragh Fionn Cormac Pádraig Ronan Tadhg Declan Cillian Diarmuid'),
        last: c("Murphy, Kelly, O'Sullivan, Walsh, O'Brien, Byrne, Ryan, O'Connor, O'Neill, Doyle, McCarthy, Gallagher, Doherty, Kennedy, Lynch, Quinn, Nolan, Brennan"),
    },
    fr: {
        damas: w('Camille Léa Manon Chloé Inès Mathilde Clémence Juliette Margaux Lucie Pauline Élise Anaïs Jeanne'),
        caballeros: w('Hugo Lucas Théo Antoine Baptiste Clément Maxime Julien Quentin Romain Étienne Gaspard Adrien Bastien'),
        last: w('Martin Bernard Dubois Thomas Robert Richard Petit Durand Leroy Moreau Simon Laurent Lefebvre Michel Garnier Roux Fontaine Chevalier'),
    },
    cl: {
        damas: w('Constanza Fernanda Javiera Antonia Catalina Francisca Isidora Trinidad Amanda Macarena Emilia Maite Paz Renata'),
        caballeros: w('Vicente Benjamín Cristóbal Diego Felipe Sebastián Maximiliano Raimundo Gaspar Ignacio Clemente Renato Alonso Rodrigo'),
        last: w('González Muñoz Rojas Díaz Soto Contreras Silva Sepúlveda Morales Fuentes Valenzuela Araya Espinoza Tapia Vergara Riquelme Cáceres Sandoval'),
    },
    uy: {
        damas: w('Florencia Belén Lucía Agustina Romina Carolina Manuela Constanza Guillermina Paula Clara Magdalena Soledad Inés'),
        caballeros: w('Diego Gonzalo Rodrigo Federico Mauricio Emiliano Nahuel Washington Maximiliano Sebastián Gastón Bruno Andrés Marcelo'),
        last: w('Rodríguez Fernández Silva Pereira Olivera Techera Cardozo Núñez Acosta Techeira Machado Suárez Méndez Viera Bentancor Píriz Larrosa Etcheverry'),
    },
};

export const hasNames = (flag: string) => flag in POOLS;
export const poolOf = (flag?: string) => (flag && POOLS[flag]) || AR;
