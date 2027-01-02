/*
 * De dónde es cada equipo y cómo se llama su gente. Son nombres y apellidos comunes de cada país combinados al
 * azar, sin tomar a ningún jugador real: una coincidencia es casualidad. Datos puros.
 */
import { LARGOS } from './apellidos-largos.ts';
import { PAST } from './past.ts';
import { VINTAGE_TEAMS } from './vintage-teams.ts';
export interface People { f: string[]; m: string[]; last: string[]; /** Peso de cada tono de piel, del más claro al más oscuro. */ skin: number[]; /** Solo pelo oscuro. */ dark?: boolean; /** Apellidos de varón, donde cambian con el género. */ lastM?: string[] }
const p = (m: string, f: string, last: string, skin: number[], dark?: boolean): People => ({ m: m.split(' '), f: f.split(' '), last: last.split(' ').map((q) => q.replace(/_/g, ' ')), skin, dark });
const PALE = [6, 4, 1, 0.4, 0.3, 0.3], SOUTH = [4, 6, 5, 2, 0.6, 0.3], MIX = [5, 4, 2, 1.5, 1.5, 1.5], EAST = [3, 6, 4, 0.6, 0, 0], PACIFIC = [0, 0.4, 2, 6, 5, 1], AFRICA = [0, 0, 0.2, 0.6, 3, 7], GULF = [0.5, 3, 6, 4, 1, 0.4];

export const PEOPLE: Record<string, People> = {
    ARG: p('Facundo Tomás Joaquín Santiago Matías Nicolás Agustín Lautaro Bautista Ignacio Franco Martín Lucas Pedro Juan Manuel Simón Felipe Ramiro Gonzalo',
        'Sofía Valentina Camila Martina Lucía Agustina Florencia Julieta Micaela Rocío Catalina Milagros Delfina Pilar Victoria Josefina Emilia Renata Paula Guadalupe',
        'Ferreyra Aguirre Bustos Correa Domínguez Ledesma Medina Olivera Quiroga Sosa Vera Zárate Cabral Ojeda Paredes Villalba Funes Arce Luna Peralta Roldán Iriarte Bravo Carranza Molina Acosta Ponce Heredia Navarro Giménez', [5, 6, 5, 3, 1.4, 0.8]),
    URU: p('Santiago Mateo Felipe Diego Leandro Rodrigo Andrés Agustín Gastón Alfonso Joaquín Bruno Emiliano Mauricio', 'Manuela Florencia Belén Agustina Lucía Victoria Constanza Sofía Mercedes Pilar Julieta Teresa Milagros Carolina',
        'Rodríguez Pereira Silveira Techera Olivera Cardozo Viera Machado Núñez Suárez Echenique Píriz Umpiérrez Bentancor Sosa Larrosa Berruti Méndez Fagúndez Aguerre Barreiro Pintos Rivero Lemos Camejo Dutra Acevedo Izaguirre', SOUTH),
    CHI: p('Matías Cristóbal Benjamín Vicente Rodrigo Sebastián Clemente Ignacio Diego Tomás Raimundo Alfonso Marcelo Esteban', 'Antonia Constanza Fernanda Francisca Catalina Josefa Isidora Javiera Camila Trinidad Manuela Sofía Amanda Paula',
        'Muñoz Rojas Contreras Sepúlveda Araya Fuentes Espinoza Valenzuela Tapia Reyes Riquelme Vergara Cáceres Pizarro Figueroa Cifuentes Carrasco Henríquez Donoso Bravo Sandoval Orellana Jara Alarcón Poblete Garrido Salinas Maturana', SOUTH, true),
    PAR: p('Cristian Marcelo Óscar Gustavo Rodrigo Iván Fernando Matías Julio Arturo Hugo Diego Alejandro Ramón', 'Liz Fátima Rosa Paola Lorena Jessica Belén Araceli Romina Noelia Tamara Larissa Cinthia Dahiana',
        'Benítez Ayala Villalba Giménez Cañete Duarte Ortigoza Bogado Cáceres Franco Insfrán Areco Báez Colmán Galeano Ovelar Riveros Samudio Torales Vázquez Zayas Brítez Candia Escurra Mereles Notario Recalde Sanabria', SOUTH, true),
    COL: p('Juan Andrés Camilo Santiago Julián Mateo Nicolás Jhon Daniel Esteban Felipe Óscar Brayan Wilson', 'Valentina Daniela Laura Natalia Camila Juliana Paola Sara Alejandra Manuela Luisa Yuliana Tatiana Marcela',
        'Rodríguez Gómez Restrepo Zapata Ospina Mosquera Valencia Quintero Cárdenas Londoño Rincón Hurtado Palacios Arango Marín Bedoya Castaño Giraldo Moreno Pinzón Cuéllar Murillo Betancur Echeverri Hinestroza Salazar Tovar Urrego', SOUTH, true),
    PER: p('Luis Carlos José Renzo Diego Alonso Gonzalo Piero Jesús Rodrigo Sebastián Ítalo Marco Joaquín', 'Milagros Fiorella Rosa Lucía Ximena Carmen Andrea Alessandra Katherine Diana Pamela Brenda Claudia Mayra',
        'Quispe Flores Huamán Mamani Rojas Chávez Ramos Mendoza Castillo Vargas Paredes Salazar Ccori Gutiérrez Espinoza Cárdenas Zegarra Bustamante Tello Arana Velarde Cornejo Palomino Ugarte Yupanqui Chumpitaz Loayza Rengifo', SOUTH, true),
    BOL: p('Luis Marco Rodrigo José Álvaro Diego Mauricio Fernando Jorge Sergio Boris Limbert Cristian Pablo', 'Carla Daniela Andrea Mariela Gabriela Ximena Natalia Paola Ruth Claudia Lizeth Vania Alejandra Patricia',
        'Mamani Quispe Condori Vargas Rojas Flores Gutiérrez Choque Suárez Justiniano Vaca Cuéllar Áñez Montaño Terrazas Camacho Peredo Antelo Soliz Zeballos Aguilera Barba Roca Chávez Durán Molina Salvatierra Arce', SOUTH, true),
    MEX: p('José Luis Alejandro Carlos Miguel Eduardo Ricardo Fernando Emilio Rodrigo Iván Héctor Raúl Diego', 'Guadalupe Fernanda Ximena Daniela Karla Mariana Alejandra Regina Paulina Jimena Brenda Itzel Andrea Montserrat',
        'Hernández García Martínez López González Pérez Sánchez Ramírez Cruz Flores Gómez Morales Vázquez Jiménez Reyes Torres Ortega Castillo Mendoza Aguilar Salazar Guerrero Cervantes Escobedo Lozano Zamora Barrera Villarreal', SOUTH, true),
    BRA: p('Lucas Gabriel Rafael Matheus Felipe Thiago Bruno Gustavo Leonardo Caio Vinícius Danilo João Diego', 'Beatriz Larissa Camila Bianca Letícia Mariana Isabela Thalita Raquel Luiza Gabriela Amanda Júlia Fernanda',
        'Silva Santos Oliveira Souza Lima Pereira Ferreira Alves Ribeiro Carvalho Gomes Martins Araújo Rocha Barbosa Nascimento Moreira Cardoso Teixeira Batista Moura Campos Freitas Nogueira Duarte Macedo Peixoto Siqueira', [3, 4, 4, 4, 4, 3], true),
    ESP: p('Álvaro Pablo Sergio Javier Marcos Iñaki Jorge Rubén Gonzalo Asier Víctor Mario Álex Joan', 'Laura Marta Carla Lucía Beatriz Irene Alba Nerea María Clara Sara Inés Paula Leire',
        'García Fernández López Martínez Sánchez Romero Alonso Gutiérrez Navarro Torres Ramos Gil Serrano Blanco Castro Ortega Delgado Marín Pascual Garrido Echeverría Urrutia Puig Ferrer Vidal Soler Mendizábal Aranda', [6, 6, 3, 0.8, 0.3, 0.3]),
    POR: p('João Tomás Rodrigo Duarte Nuno Afonso Diogo Manuel Vasco Francisco Martim Simão Pedro Gonçalo', 'Inês Mariana Beatriz Carolina Matilde Leonor Joana Marta Catarina Rita Ana Francisca Teresa Sara',
        'Silva Ferreira Costa Marques Pinto Lopes Fonseca Cardoso Sousa Rodrigues Correia Mendes Nunes Almeida Tavares Vieira Machado Figueiredo Cunha Azevedo Moura Neves Coelho Antunes Guerreiro Matos Faria Pacheco', [6, 6, 3, 1, 0.6, 0.5]),
    FRA: p('Antoine Hugo Thomas Lucas Julien Maxime Baptiste Clément Mathieu Romain Paul Théo Louis Bastien', 'Camille Manon Léa Chloé Pauline Marine Élise Margaux Clara Inès Juliette Anaïs Lucie Émilie',
        'Martin Bernard Dubois Laurent Lefebvre Moreau Girard Fournier Mercier Blanchard Faure Rousseau Garnier Chevalier Lacroix Marchand Perrin Renaud Barbier Carpentier Delmas Lafitte Cazenave Bonnet Fabre Roussel Diallo Traoré', MIX),
    ITA: p('Marco Lorenzo Alessandro Matteo Federico Tommaso Niccolò Giacomo Edoardo Emanuele Andrea Riccardo Pietro Davide', 'Giulia Chiara Francesca Sara Beatrice Alessia Elisa Martina Valeria Silvia Noemi Giada Michela Ilaria',
        'Rossi Ferrari Bianchi Romano Colombo Ricci Marino Greco Conti Gallo Mancini Costa Giordano Rizzo Lombardi Moretti Barbieri Fontana Santoro Mariani Rinaldi Caruso Ferrara Galli Martini Leone Longo Gentile', [6, 6, 3, 0.8, 0.5, 0.4]),
    ENG: p('Jack Harry George Tom Ben Will Oliver James Charlie Sam Joe Alex Henry Luke', 'Emily Jess Holly Abby Sophie Hannah Ellie Lucy Megan Amy Zoe Rosie Lily Grace',
        'Smith Taylor Brown Wilson Johnson Wright Walker Robinson Thompson White Hughes Edwards Green Hall Wood Harris Clarke Jackson Turner Hill Cooper Ward Morris Baker Carter Bennett Shaw Palmer', MIX),
    IRL: p('Donal Cian Cormac Patrick Rory Eoin Darragh Oisín Tadhg Ronan Michael Liam Niall Fionn', 'Aoife Niamh Ciara Sinéad Róisín Orla Emma Katie Sarah Gráinne Deirdre Clodagh Méabh Eimear',
        "Murphy Kelly O'Sullivan Walsh O'Brien Byrne Ryan O'Connor O'Neill O'Reilly Doyle McCarthy Gallagher Doherty Kennedy Lynch Murray Quinn Moore McLoughlin Connolly Daly Nolan Dunne Brennan Burke Collins Fitzgerald", PALE),
    SCO: p('Callum Finlay Jamie Rory Ewan Angus Cameron Hamish Duncan Fraser Craig Scott Struan Lewis', 'Eilidh Kirsty Isla Rachel Catriona Mairi Fiona Morag Skye Heather Lana Shona Iona Ailsa',
        'MacDonald Campbell Stewart Robertson Anderson Reid Murray Paterson Morrison Ross Ferguson Cameron Hamilton Graham Johnston Duncan McKenzie Kerr Mackay Sinclair Wallace Gibson Drummond Crawford Munro Boyd Lindsay Innes', PALE),
    WAL: p('Rhys Dylan Meirion Owen Ieuan Emyr Gwilym Huw Morgan Evan Gethin Iestyn Carwyn Siôn', 'Carys Bethan Megan Ffion Sian Cerys Rhian Elin Lowri Gwen Nia Alisha Kelsey Manon',
        'Jones Williams Davies Evans Thomas Roberts Lewis Hughes Morgan Griffiths Edwards Owen James Rees Price Jenkins Morris Powell Lloyd Llewellyn Bowen Pritchard Howells Vaughan Parry Watkins Gwynne Probert', PALE),
    NZL: p('Tane Wiremu Josh Sam Caleb Hemi Ethan Nikau Luke Mason Rawiri Daniel Tama Liam', 'Aroha Kiri Ruby Mereana Maia Hannah Anahera Georgia Ngaire Kelsey Grace Hana Alana Chelsea',
        'Ngata Tamihana Parata Walker Harris Te_Rangi Mitchell Henare Robinson Wihongi Taylor Rangihuna Leota Faleafa Clarke Tuhoro Cooper Hohepa Bennett Manihera Lealofi Edwards Tawhai Fraser Pomare Hughes Tupou Reid', [3, 4, 4, 5, 3, 0.5]),
    AUS: p('Lachlan Cooper Jake Angus Ryan Mitchell Harrison Tyson Noah Dylan Hunter Matt Isaac Jordan', 'Matilda Georgia Piper Jaime Maddison Brooke Tahlia Kaitlyn Imogen Mackenzie Ruby Amy Eliza Bridget',
        'Thompson Kelly Anderson Ryan Mitchell Campbell Walker Harrison Murphy Stewart Edwards Fraser Cook Marshall Gibson Lawson Hunt Webb Sheridan Burns Palmer Dawson Nolan Donnelly Simpson Wallace Fisher Gordon', [5, 4, 2, 2, 1.6, 0.6]),
    RSA: p('Pieter Johan Sipho Willem Thabo Deon Lwazi Ruan Jaco Mandla Hendrik Bongani Stefan Ayanda', 'Lerato Zinhle Anneke Nomsa Marike Babalwa Thandi Chané Ilse Andiswa Naledi Elise Nokuthula Karien',
        'Botha Van_der_Merwe Nkosi Pretorius Dlamini Venter Coetzee Mthembu Kruger Ndlovu Du_Plessis Swart Khumalo Fourie Jacobs Mokoena Steyn Zulu Nel Sithole Viljoen Mbatha Oosthuizen Mahlangu Joubert Adams Ngcobo Barnard', [5, 4, 1.5, 2, 3, 4]),
    USA: p('Tyler Chris Ryan Joe Marcus Brandon Kyle Austin David Nate Cody Jamal Will Derek', 'Ashley Kayla Taylor Lauren Megan Jordan Brianna Haley Alexis Danielle Emily Kristi Morgan Tess',
        'Johnson Miller Davis Anderson Wilson Moore Jackson Thompson Martinez Clark Lewis Robinson Young Hernandez King Wright Scott Baker Nelson Mitchell Carter Phillips Turner Parker Collins Brooks Sanders Peterson', [4, 4, 2.5, 2, 2, 2]),
    CAN: p('Liam Connor Tyler Evan Matt Lucas Andrew Cole Brock Kyle Josh Eric Patrick Owen', 'Olivia Brianna Emily Karen Sophie Laetitia Taylor Mackenzie Paige Courtney Alysha Justine Daria Caroline',
        'Tremblay Campbell MacDonald Roy Gagnon Wilson Martin Morrison Fraser Bouchard Clarke McLean Singh Gauthier Thompson Reid Pelletier Stewart Kennedy Grant Lavoie Murray Hughes Fortin Bell Sullivan Côté Graham', MIX),
    FIJ: p('Epeli Manoa Seru Inoke Jone Sakiusa Viliame Taniela Emori Ratu Isoa Mosese Filipo Kitione', 'Raijieli Vani Ana Litia Mereseini Karalaini Akanisi Salanieta Adi Merewalesi Alowesi Vika Sereima Losana',
        'Waqa Koroi Ratuva Naivalu Bulivou Cakau Qalo Vuetaki Rokotuivuna Tamani Nabou Delai Tawake Rabuka Naulu Vosarogo Bale Kuruvoli Lesuma Turaga Veitayaki Radrodro Dakuna Tabua Masi Volavola Nawaqa Tuisawau', [0, 0, 0.6, 3, 6, 4], true),
    SAM: p('Sione Pita Manu Iosefa Tavita Fetu Semi Alapati Lauti Mikaele Junior Tuna Peni Falaniko', 'Sina Leilani Tala Mele Lagi Ana Moana Teuila Lusi Saga Sulu Olive Malia Fetu',
        'Tuiasosopo Faleolo Matagi Asiata Fuimaono Lauina Tuiloma Sapolu Leota Aumua Tagaloa Maiava Tuala Mulipola Vaeluaga Lealaiauloto Faumuina Aiono Tofaeono Meredith Tamasese Seiuli Papali\'i Fepulea\'i Lafaele Tauiliili Siaosi Mataafa', PACIFIC, true),
    TGA: p('Sione Viliami Tevita Paula Semisi Fetu\'u Kalolo Maile Samisoni Uiliami Mosese Soane Penisimani Lopeti', 'Mele Ana Sela Lupe \'Ofa Siokapesi Vika Salote Luseane Kalo Seini Pisila Tupou Lesieli',
        'Tupou Taufa Lolohea Fonua Pulu Moala Havili Tuineau Ngalu Latu Vea Tonga Kaufusi Manu Finau Hafoka Langi Mateo Naufahu Palu Fusitu\'a Tapueluelu Uhila Veikune Afu Funaki Lavaka Mahe', PACIFIC, true),
    GEO: p('Giorgi Luka Davit Nika Levan Irakli Beka Vano Tornike Lasha Sandro Merab Zurab Mikheil', 'Nino Mariam Ana Tamar Salome Ketevan Natia Elene Lika Teona Maka Nana Eka Tea',
        'Beridze Kapanadze Gelashvili Maisuradze Giorgadze Lomidze Tsiklauri Kvaratskhelia Bolkvadze Khutsishvili Mchedlishvili Gogoladze Tsereteli Shengelia Chanturia Japaridze Abashidze Gogichaishvili Metreveli Kiknadze Dolidze Sulaberidze Janelidze Tabatadze Mamulashvili Kobakhidze Akhvlediani Rukhadze', [6, 6, 2.5, 0.4, 0, 0], true),
    ROU: p('Andrei Mihai Alexandru Cristian Florin Ionuț Marius Ovidiu Vlad Gabriel Ștefan Nicolae Radu Sorin', 'Ioana Andreea Maria Elena Alexandra Cristina Diana Raluca Simona Gabriela Mihaela Roxana Bianca Oana',
        'Popescu Ionescu Popa Radu Dumitru Stan Stoica Gheorghe Matei Ciobanu Rusu Moldovan Munteanu Lazăr Florea Neagu Dinu Ilie Marin Tudor Dobre Barbu Nistor Cristea Manea Voicu Toma Oprea', PALE),
    JPN: p('Kenta Yuto Ryota Shota Takumi Daichi Kazuki Naoki Yuki Hiroshi Kaito Sho Ryohei Taiga', 'Yui Sakura Mio Haruka Ayaka Misaki Nanami Hinata Rin Mai Kana Yuki Saki Ami',
        'Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki Yamaguchi Matsumoto Inoue Kimura Hayashi Shimizu Saito Mori Ikeda Hashimoto Ishikawa Ogawa Goto Okada Hasegawa', EAST, true),
    KOR: p('Min-jun Seo-jun Ji-hoon Hyun-woo Dong-hyun Jun-ho Sung-min Tae-yang Jae-won Yong-ho Kyung-soo Woo-jin Sang-hyun Gun-woo', 'Ji-woo Seo-yeon Min-ji Ha-eun Soo-bin Ye-jin Hye-jin Da-eun Eun-ji Yu-na Su-jin Bo-ram Ah-reum So-hee',
        'Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Oh Seo Shin Kwon Hwang Ahn Song Yoo Hong Jeon Ko Moon Yang Son Bae Baek Heo', EAST, true),
    CHN: p('Wei Jun Hao Lei Tao Ming Peng Bo Chao Kai Long Yang Feng Zhi', 'Jing Li Yan Xia Mei Ying Fang Hui Lan Xue Min Ting Yu Qian',
        'Wang Li Zhang Liu Chen Yang Huang Zhao Wu Zhou Xu Sun Ma Zhu Hu Guo He Gao Lin Luo Zheng Liang Xie Song Tang Deng Feng Han', EAST, true),
    HKG: p('Ka-ho Chun-kit Tsz-hin James Wai-lun Matthew Ho-yin Joshua Kin-ming Alex Chi-fung Liam Man-kit Callum', 'Wing-yan Hoi-ching Ka-yan Chloe Tsz-ying Sze-wai Natasha Yuen-ting Mei-kwan Jasmine Lok-yi Hiu-tung Pak-yan Georgia',
        'Chan Wong Cheung Lau Lee Ng Cheng Leung Ho Kwok Lam Yip Tsang Fung Mak Poon Tam Chow Hui Siu Harris Lo Yeung Roberts Tse Choi Kwan Sinclair', EAST, true),
    KAZ: p('Daniyar Arman Nurlan Timur Yerlan Askar Ruslan Marat Aidos Olzhas Dias Alikhan Sanzhar Yerzhan', 'Aigerim Dana Karina Madina Anna Svetlana Aliya Darya Kuralai Olga Zhanar Irina Saule Tatyana',
        'Akhmetova Omarova Ibragimova Kim Suleimenova Ivanova Kasymova Abdrakhmanova Petrova Zhumabaeva Nurgalieva Smirnova Tulegenova Iskakova Bekova Kuznetsova Yessenova Popova Serikova Mukhametova Sadykova Baranova Tasbulatova Karimova Alieva Rakhimova Orlova Zhaksylykova', EAST),
    GER: p('Lukas Jan Felix Niklas Jonas Tim Maximilian Paul Moritz Tobias Hannes Fabian Julian Marcel', 'Lena Anna Hannah Laura Charlotte Greta Nike Pia Lisa Marie Selin Jette Franzisca Emma',
        'Müller Schmidt Schneider Fischer Weber Meyer Wagner Becker Schulz Hoffmann Koch Richter Klein Wolf Schröder Neumann Schwarz Zimmermann Braun Krüger Hofmann Hartmann Lange Krause Lehmann Köhler Herrmann König', PALE),
    SUI: p('Luca Marc Simon Nils Yannick Cyrill Jonas Loïc Fabio Reto Bastien Nico Urs Kevin', 'Lara Nina Céline Laura Selina Noémie Fabienne Sarah Alina Chiara Léonie Vanessa Mirjam Elena',
        'Meier Keller Huber Brunner Baumann Frei Moser Gerber Steiner Schmid Favre Rochat Graf Bühler Zürcher Blanc Hofer Ammann Kunz Rey Aebischer Bianchi Monnier Suter Wyss Jaquet Käser Egli', PALE),
    BEL: p('Thomas Arthur Loïck Simon Victor Alexander Felix Tom Cédric Florent Nathan Maxime Jens Antoine', 'Emma Louise Charlotte Alix Ambre Judith Stephanie Michelle Lien Delphine Barbara Justine Noor Pauline',
        'Peeters Janssens Maes Jacobs Willems Claes Goossens Wouters De_Smet Dubois Lambert Dupont Leroy Vermeulen Van_Damme Hermans Aerts Michiels Martens Lemaire Declercq Simon De_Backer Pauwels Desmet Cools Verhoeven Renard', PALE),
    NED: p('Daan Thijs Lars Bram Jorrit Floris Jip Sander Koen Tijn Steijn Pepijn Joep Luuk', 'Sanne Lotte Fleur Femke Marijn Iris Noor Eva Anouk Maud Pien Roos Merel Tessa',
        'De_Jong Jansen De_Vries Van_den_Berg Bakker Visser Smit Meijer De_Boer Mulder De_Groot Bos Vos Peters Hendriks Van_Leeuwen Dekker Brouwer De_Wit Dijkstra Smits De_Graaf Van_der_Meer Kok Jacobs Vermeer Van_Dam Schouten', PALE),
    KEN: p('Brian Stephen Martin Dennis Samuel Vincent George Alvin Peter Eugene Felix Jacob Patrick Oscar', 'Faith Grace Mercy Janet Beatrice Lilian Sheila Judith Naomi Stella Christabel Diana Celestine Moreen',
        'Otieno Ochieng Odhiambo Wanjala Mwangi Kamau Kiprotich Omondi Onyango Njoroge Kimani Wafula Barasa Kipchumba Cheruiyot Oduor Owino Mutua Muriuki Juma Simiyu Keter Musyoka Achieng Okello Rotich Karanja Wekesa', AFRICA, true),
    NAM: p('Hendrik Festus Riaan Johannes Petrus Immanuel Werner Josef Simon Ralf Elias Heinrich Tobias Gideon', 'Anna Maria Selma Ndapewa Johanna Hilma Elize Frieda Martha Rachel Tangeni Lahja Petrina Ingrid',
        'Van_Wyk Beukes Nangolo Kotze Shikongo Hamutenya Louw Kaujeua Visser Nghipondoka Theron Van_Zyl Katjijeko Haimbodi Blom Kisting Shilongo Engelbrecht Amukwaya Diergaardt Iipumbu Cloete Shivute Garoeb Isaacks Nekongo Swartbooi Hangula', [4, 3, 1.5, 2, 3, 4]),
    ZIM: p('Tawanda Tendai Farai Kudzai Tinashe Takudzwa Brendan Simba Tafadzwa Tatenda Munashe Ngoni Lovemore Ian', 'Chipo Rudo Nyasha Tariro Rumbidzai Tsitsi Vimbai Precious Fadzai Memory Kudzai Ruvimbo Tanaka Patience',
        'Moyo Ncube Sibanda Ndlovu Dube Mapfumo Chikwanha Chiweshe Mandaza Marufu Nyathi Chirwa Makoni Gumbo Zhou Chigumbura Mutasa Kaseke Muranda Chitando Hove Matinenga Tshuma Mhlanga Zvobgo Nyoni Madziva Cooper', AFRICA, true),
    UGA: p('Joseph Samuel Moses Isaac Simon Timothy Denis Brian Ronald Marvin Emmanuel Richard Geoffrey Allan', 'Grace Peace Sarah Agnes Winnie Emily Charlotte Juliet Lydia Rita Doreen Esther Mary Irene',
        'Okello Ssentongo Mukasa Kato Wasswa Lubega Okot Musoke Akena Ochola Nsubuga Kiggundu Tumwine Opio Byaruhanga Kizito Mugisha Ssebunya Lutaaya Ocen Kyagulanyi Tumusiime Walusimbi Nakibinge Obua Mwesigwa Katende Lwanga', AFRICA, true),
    CIV: p('Koffi Yao Kouamé Serge Didier Abdoulaye Franck Bakary Aboubacar Max Cédric Hervé Issa Olivier', 'Aya Adjoua Fatou Mariam Awa Sandrine Aminata Rosine Edwige Affoué Nadège Carine Salimata Estelle',
        'Kouassi Koné Traoré Ouattara Coulibaly Yao Konan Touré Bamba Diabaté N\'Guessan Kouadio Diarra Gnahoré Cissé Dembélé Kouakou Fofana Zadi Kouamé Doumbia Sanogo Bakayoko Gbané Séka Tano Brou Djédjé', AFRICA, true),
    SEN: p('Mamadou Cheikh Ousmane Ibrahima Moussa Abdou Alioune Pape Babacar Modou Lamine Souleymane Malick Assane', 'Fatou Aïssatou Mariama Khady Awa Ndeye Aminata Coumba Adama Sokhna Bineta Rama Astou Mame',
        'Diop Ndiaye Fall Diallo Sow Gueye Faye Sarr Ba Seck Diouf Cissé Mbaye Thiam Kane Sy Diagne Niang Camara Ndour Sané Badji Mendy Touré Gomis Dieng Lô Wade', AFRICA, true),
    ZAM: p('Chanda Mwape Edward Kelvin Mulenga Israel Laston Bwalya Terry Elijah Joseph Davy Emmanuel Musonda', 'Mutinta Chileshe Natasha Bupe Mwansa Grace Thandiwe Ruth Esnart Precious Chola Racheal Misozi Namukolo',
        'Banda Phiri Mwale Tembo Zulu Mulenga Chanda Bwalya Daka Lungu Sakala Mumba Kabwe Musonda Chilufya Sinkala Nkhata Kapembwa Mwanza Chisenga Kalaba Mbewe Siame Mutale Zimba Kaunda Njobvu Simukonda', AFRICA, true),
    ALG: p('Yacine Karim Sofiane Amine Nassim Mehdi Bilal Samir Walid Riad Ilyes Rayan Hakim Nadir', 'Amina Yasmine Lina Nour Imane Sarah Meriem Khadija Samira Rania Sabrina Nadia Hiba Asma',
        'Benali Bouzid Haddad Mansouri Brahimi Belkacem Saadi Hamidi Cherif Meziane Boudiaf Zerrouki Khelifi Amrani Ait_Ahmed Benyahia Bouchareb Ziani Larbi Rahmani Slimani Kaci Ouali Guendouz Taleb Mokrani Ferhat Djebbar', GULF, true),
    UAE: p('Mohammed Ahmed Khalid Saeed Omar Yousef Hamad Rashid Sultan Majid Luke James Ali Faisal', 'Fatima Aisha Mariam Noura Hessa Shamma Latifa Sara Alya Maitha Reem Amna Moza Salama',
        'Al_Shamsi Al_Mansoori Al_Nuaimi Al_Marri Al_Hammadi Al_Ketbi Al_Zaabi Al_Mazrouei Al_Blooshi Al_Suwaidi Al_Dhaheri Al_Kaabi Al_Falasi Al_Ali Al_Ameri Al_Shehhi Al_Qubaisi Al_Muhairi Stevenson Al_Hosani Al_Tunaiji Al_Rumaithi Wright Al_Darmaki Al_Jaberi Van_Rooyen Al_Naqbi Al_Mheiri', GULF, true),
    MAS: p('Azwan Hafiz Faiz Amirul Syafiq Izzat Hakim Firdaus Danial Aiman Zulkifli Wan Rizal Nazrin', 'Nurul Siti Aisyah Farah Nadia Izzati Syafiqah Hidayah Aina Fatin Amira Sofea Hani Liyana',
        'Abdullah Ismail Hassan Rahman Ibrahim Osman Yusof Ahmad Zainal Hamzah Razak Salleh Idris Karim Tan Mansor Mokhtar Aziz Bakar Zakaria Nordin Jamaludin Rosli Lim Halim Sulaiman Othman Subramaniam', [0.5, 3, 6, 4, 1, 0], true),
    IND: p('Arjun Rohit Vikram Rahul Sanjay Aditya Karan Nikhil Suresh Anil Deepak Manoj Ravi Ajay', 'Priya Anjali Kavita Pooja Ritu Shreya Meena Divya Asha Lakshmi Swati Nisha Kiran Rekha',
        'Singh Kumar Sharma Patel Rao Yadav Das Gill Pal Reddy Nair Thakur Chauhan Verma Minz Kujur Sandhu Tirkey Gurung Naik Mishra Rathore Barla Menon Joshi Bhatt Sahu Dhillon', [0.2, 2, 5, 6, 4, 0.6], true),
    PAK: p('Bilal Usman Hamza Adeel Faisal Kashif Imran Zubair Shahid Tariq Asad Waqas Junaid Saqib', 'Ayesha Sana Hina Maryam Zainab Iqra Nimra Rabia Sidra Bushra Amna Kiran Sadia Farah',
        'Khan Ahmed Hussain Malik Butt Iqbal Raza Shah Mahmood Akhtar Javed Aslam Rafiq Chaudhry Qureshi Bashir Mirza Siddiqui Awan Gondal Saeed Nawaz Rehman Yousaf Baig Dar Abbasi Farooq', [0.2, 3, 6, 5, 2, 0.2], true),
    EGY: p('Mahmoud Karim Youssef Mostafa Hossam Tarek Amr Sherif Khaled Hany Walid Ramy Islam Ziad', 'Nada Salma Heba Yara Mona Dina Rana Farida Habiba Aya Laila Hagar Shaimaa Mai',
        'Hassan Ibrahim Mansour Fathy Gaber Sayed Abdelrahman Fouad Shawky Ramadan Osman Zaki Farag Nabil Soliman Kamel Helmy Badawy Hegazy Moussa Darwish Salem Ashour Ragab Eid Selim Tawfik Gomaa', GULF, true),
    AUT: p('Lukas Maximilian Florian Michael Sebastian Benjamin Franz Philipp Fabian Oliver Moritz Leon Matthias Dominik', 'Anna Laura Katharina Johanna Marie Theresa Lena Daniela Corinna Magdalena Julia Eva Nora Marlies',
        'Gruber Huber Wagner Pichler Steiner Moser Mayer Hofer Leitner Berger Fuchs Eder Fischer Schmid Winkler Weber Schwarz Maier Reiter Brunner Lang Baumgartner Auer Wimmer Egger Aigner Wallner Lechner', PALE),
    POL: p('Jakub Mateusz Paweł Tomasz Michał Krzysztof Wojciech Marcin Adam Kamil Bartosz Łukasz Dawid Rafał', 'Anna Katarzyna Magdalena Zuzanna Julia Aleksandra Karolina Natalia Marta Paulina Weronika Joanna Monika Oliwia',
        'Nowak Kowalczyk Wójcik Woźniak Mazur Krawczyk Kaczmarek Zając Król Wróbel Wieczorek Stępień Dudek Pawlak Sikora Baran Duda Szewczyk Pietrzak Marciniak Bąk Kubiak Wilk Lis Sobczak Kołodziej Urban Ratajczak', PALE),
    CZE: p('Jan Petr Tomáš Jakub Martin Lukáš Ondřej Filip David Vojtěch Marek Adam Matěj Pavel', 'Tereza Kateřina Barbora Lucie Adéla Kristýna Veronika Markéta Nikola Anna Natálie Klára Eliška Michaela',
        'Nováková Svobodová Dvořáková Černá Procházková Kučerová Veselá Horáková Němcová Marková Pokorná Pospíšilová Hájková Králová Jelínková Růžičková Benešová Fialová Sedláčková Doležalová Zemanová Kolářová Navrátilová Čermáková Vaňková Urbanová Blažková Kratochvílová', PALE),
    KAZM: p('Daniyar Arman Nurlan Timur Yerlan Askar Ruslan Marat Aidos Olzhas Dias Alikhan Sanzhar Yerzhan', 'Aigerim Dana Karina Madina Anna Svetlana Aliya Darya Kuralai Olga Zhanar Irina Saule Tatyana',
        'Akhmetov Omarov Ibragimov Kim Suleimenov Ivanov Kasymov Abdrakhmanov Petrov Zhumabaev Nurgaliev Smirnov Tulegenov Iskakov Bekov Kuznetsov Yessenov Popov Serikov Mukhametov Sadykov Baranov Tasbulatov Karimov Aliev Rakhimov Orlov Zhaksylykov', EAST),
    CZEM: p('Jan Petr Tomáš Jakub Martin Lukáš Ondřej Filip David Vojtěch Marek Adam Matěj Pavel', 'Tereza Kateřina Barbora Lucie Adéla Kristýna Veronika Markéta Nikola Anna Natálie Klára Eliška Michaela',
        'Novák Svoboda Dvořák Černý Procházka Kučera Veselý Horák Němec Marek Pokorný Pospíšil Hájek Král Jelínek Růžička Beneš Fiala Sedláček Doležal Zeman Kolář Navrátil Čermák Vaněk Urban Blažek Kratochvíl', PALE),
    RUS: p('Dmitri Ivan Sergei Nikita Mikhail Pavel Andrei Anton Kirill Roman Oleg Viktor Maksim Yegor', 'Anastasia Ekaterina Olga Maria Daria Polina Ksenia Alina Yulia Natalia Vera Elena Irina Kristina',
        'Ivanov Smirnov Kuznetsov Popov Volkov Morozov Petrov Sokolov Lebedev Kozlov Novikov Orlov Makarov Nikitin Zakharov Belov Gusev Titov Fomin Baranov Kiselev Ilin Tarasov Komarov Zhukov Vinogradov Belyaev Medvedev', PALE),
    UKR: p('Oleksandr Andriy Dmytro Serhiy Vasyl Bohdan Taras Yuriy Mykola Ihor Maksym Roman Denys Artem', 'Olena Iryna Oksana Kateryna Yana Maryna Anna Sofia Nataliya Daryna Yulia Tetyana Larysa Khrystyna',
        'Shevchenko Kovalenko Bondarenko Tkachenko Kravchenko Oliynyk Shevchuk Polishchuk Boyko Moroz Lysenko Rudenko Savchenko Petrenko Marchenko Melnyk Kovalchuk Hrytsenko Klymenko Pavlenko Vasylenko Sydorenko Ponomarenko Koval Zinchuk Romaniuk Kushnir Bilyk', PALE),
    FIN: p('Mikko Antti Juha Ville Lauri Eero Janne Olli Timo Aleksi Jari Otto Sami Tuomas', 'Aino Emmi Laura Sanna Kaisa Noora Heidi Veera Outi Milla Jenna Riikka Iida Suvi',
        'Korhonen Virtanen Mäkinen Nieminen Mäkelä Hämäläinen Laine Heikkinen Koskinen Järvinen Lehtonen Saarinen Salminen Heinonen Niemi Kinnunen Salonen Turunen Laitinen Tuominen Rantanen Karjalainen Jokinen Mattila Savolainen Lahtinen Ahonen Leppänen', PALE),
    BALK: p('Marko Luka Ivan Nikola Stefan Filip Ante Dario Milan Josip Petar Damir Aleksandar Bojan', 'Ana Ivana Marija Jelena Petra Maja Katarina Milica Sara Nina Tea Lucija Dragana Tamara',
        'Horvat Kovačević Marić Jurić Novak Babić Petrović Jovanović Nikolić Marković Ilić Pavlović Stanković Knežević Popović Matić Vuković Perić Tomić Filipović Đorđević Lukić Savić Blažević Zupan Kos Hodžić Begić', PALE),
    BUL: p('Georgi Dimitar Ivan Petar Nikolay Stoyan Martin Kaloyan Viktor Boris Plamen Hristo Todor Asen', 'Maria Elena Ivana Desislava Gergana Viktoria Radostina Petya Yana Kalina Simona Nadezhda Teodora Mila',
        'Ivanov Georgiev Dimitrov Petrov Nikolov Hristov Stoyanov Todorov Iliev Angelov Marinov Vasilev Atanasov Kolev Popov Yordanov Mihaylov Stefanov Bogdanov Simeonov Kostov Genchev Rusev Tsvetkov Pavlov Dobrev Zhelev Borisov', PALE),
    HUN: p('Bence Máté Balázs Gergő Ádám Dániel Zoltán László Tamás Péter András Kristóf Attila Gábor', 'Anna Eszter Réka Zsófia Dóra Kata Nóra Lilla Petra Judit Fanni Ágnes Boglárka Vivien',
        'Nagy Kovács Tóth Szabó Horváth Varga Kiss Molnár Németh Farkas Balogh Papp Takács Juhász Lakatos Mészáros Oláh Simon Rácz Fekete Szilágyi Török Fehér Balázs Gál Kocsis Pintér Fodor', PALE),
    GRE: p('Nikos Giorgos Dimitris Kostas Yannis Panagiotis Christos Andreas Stavros Alexandros Marios Petros Thanos Spyros', 'Maria Eleni Katerina Sofia Christina Ioanna Dimitra Anna Despina Vasiliki Georgia Zoi Danai Irini',
        'Papadopoulos Georgiou Dimitriou Nikolaidis Christodoulou Ioannou Konstantinou Vlachos Makris Karagiannis Antoniou Economou Pappas Alexiou Petrou Savva Michael Andreou Lambrou Samaras Galanis Kyriakou Theodorou Stavrou Raptis Zachariou Demetriou Kokkinos', SOUTH),
    TUR: p('Emre Mehmet Burak Can Murat Ahmet Kerem Oğuz Serkan Hakan Yusuf Onur Cem Barış', 'Elif Zeynep Merve Ayşe Büşra Ece Selin Esra Derya Gizem İrem Seda Yasemin Melis',
        'Yılmaz Kaya Demir Şahin Çelik Yıldız Aydın Öztürk Arslan Doğan Kılıç Aslan Çetin Kara Koç Kurt Özkan Şimşek Polat Korkmaz Erdoğmuş Güneş Aksoy Taş Bulut Turan Acar Güler', SOUTH, true),
    ISR: p('Omer Yonatan Itay Noam Amit Daniel Eitan Uri Guy Tomer Lior Nadav Ariel Gal', 'Noa Shira Tamar Maya Yael Michal Adi Rotem Talia Hila Neta Inbar Lihi Keren',
        'Cohen Levi Mizrahi Peretz Biton Dahan Avraham Friedman Azoulay Katz Malka Amar Gabay Shapira Ohana Segal Golan Ben_David Barak Shalom Harel Navon Alon Carmi Raz Dror Sasson Tal', SOUTH),
    LATAM: p('Carlos Andrés Juan José Luis Daniel Sebastián Miguel Jorge David Alejandro Ricardo Camilo Fernando', 'María Daniela Andrea Laura Carolina Paola Natalia Gabriela Alejandra Diana Valeria Karla Mónica Lorena',
        'González Rodríguez Hernández García Martínez López Pérez Ramírez Flores Morales Castillo Rojas Vargas Mendoza Castro Ortiz Cruz Herrera Guzmán Salazar Chávez Cordero Quintero Montoya Zambrano Solano Pineda Aguilar', [2, 4, 5, 4, 2, 1], true),
    CARIB: p('Andre Kemar Dwayne Jason Marlon Shane Omar Rohan Kirk Damian Akeem Nathan Trevor Leon', 'Shanice Keisha Alicia Tamika Renee Kerry Natasha Simone Candice Jada Ayana Michelle Crystal Tricia',
        'Williams Campbell Brown Joseph Thomas Charles Alexander Baptiste Gordon Francis James Clarke Persaud Phillip Stewart Lewis Grant Ramsay Hinds Forde Pierre Bailey Reid Morgan Greenidge Baksh Ferguson Noel', [0.4, 0.6, 1, 3, 5, 5], true),
    CUW: p('Jurgen Rayvon Shurandy Gerald Quincy Elson Darryl Jeremy Roderick Randal Wilfred Orlando Curt Edson', 'Shurmina Gisette Rosaline Mirelva Urselle Daisy Indira Raquel Nathaly Sharlene Zulaika Tamira Marugia Elvira',
        'Martina Martis Isenia Maria Bernadina Winklaar Sambo Cijntje Felicia Rosaria Girigorie Hooi Jansen Leito Lourens Merkies Nicolaas Obispo Pieters Pietersz Rojer Schoop Statia Victorina Wever Zimmerman Doran Balentien', [0.4, 0.8, 1.5, 3, 5, 4], true),
    MAG: p('Youssef Anas Hamza Mehdi Oussama Reda Zakaria Amine Khalil Aymen Hichem Ismail Marouane Skander', 'Salma Fatima Imane Houda Asma Zineb Leila Rim Ines Sana Khaoula Hajar Nesrine Meriem',
        'El_Amrani Bennani Alaoui Tazi El_Idrissi Berrada Trabelsi Ben_Ali Jaziri Gharbi Mansour Chakroun Fassi Naciri Lahlou Ayari Hammami Zouari Khalfaoui Bouazizi Mabrouk Sassi Raji Chraibi Kabbaj Dridi Filali Ouahbi', GULF, true),
    WAF: p('Emeka Kwame Chidi Kofi Tunde Yaw Ibrahim Kelechi Kwabena Segun Emmanuel Samuel Uche Daniel', 'Ngozi Abena Chioma Akua Blessing Efua Amaka Esi Funmi Adwoa Grace Joy Halima Yaa',
        'Okafor Mensah Adeyemi Owusu Okonkwo Boateng Balogun Asante Eze Appiah Nwosu Osei Ogunleye Addo Bello Agyeman Obi Amoah Danjuma Quaye Ojo Tetteh Abubakar Ansah Onuoha Kamara Conteh Adjei', AFRICA, true),
    CAF: p('Jean Patrick Hervé Christian Alain Serge Moussa Boubacar Éric Fabrice Idrissa Guy Landry Aristide', 'Marie Carine Solange Aminata Grâce Clarisse Fatou Nadine Sylvie Mireille Estelle Odile Raïssa Chantal',
        'Mbarga Ngono Keïta Ouédraogo Sawadogo Mabiala Kabongo Ilunga Mukendi Nkoulou Ondo Obiang Mensah Agbeko Hounkpatin Maïga Sangaré Tshibangu Moussavou Essomba Kaboré Zongo Kalala Makosso Diabaté Adjovi Mahamat Abdoulaye', AFRICA, true),
    SAF: p('Thabo Kagiso Tebogo Sibusiso Lerato Kabelo Mpho Neo Tumelo Pule Mandla Themba Katlego Chisomo', 'Neo Boitumelo Lineo Nomvula Kefilwe Palesa Sibongile Tumi Khanya Chikondi Refilwe Nandi Mpho Thato',
        'Molefe Dlamini Mokoena Kgosi Nkosi Mosweu Simelane Mohapi Tau Seretse Mamba Letsie Masilo Phiri Banda Shongwe Modise Lekhanya Moyo Gondwe Mabuza Sebego Maseko Motsamai Nyirenda Ramotswa Mokgosi Thabane', AFRICA, true),
    LUSO: p('João Domingos Edson Nelson Hélder Mário Paulo Dário Celso Amílcar Zito Adilson Nélio Gerson', 'Lurdes Isabel Celeste Telma Marta Ana Nádia Elsa Amélia Graça Ivone Helena Sónia Neusa',
        'dos_Santos Manuel Macuácua Domingos Mondlane Cossa Neto Machava António Sebastião Francisco Tembe Langa Miguel Cumbe Nhantumbo Kiala Quissanga Gaspar Sitoe Bila Mabunda Pedro Joaquim Matsinhe Cambundo Lopes Bernardo', AFRICA, true),
    MAD: p('Tojo Hery Rivo Mamy Faly Lova Tiana Andry Solofo Haja Fidy Mihaja Jean Zo', 'Voahangy Lalao Fara Noro Miora Hanta Soa Vola Tiana Felana Mialy Sariaka Ony Volana',
        'Rakoto Rabe Randria Rasoa Razafy Andriana Ramaro Ravelo Rajaona Rasolofo Rakotoarisoa Randrianasolo Rabemanana Andriamanana Razafindra Ratsimba Rafaralahy Ramanantsoa Raharison Rakotomalala Ravalison Randriamana Rabearisoa Andrianina Rasamoela Raveloson Razanaka Rakotonirina', [0, 0.4, 3, 6, 4, 1.5], true),
    THA: p('Somchai Anan Kittipong Niran Prasert Wichai Thanawat Nattapong Surasak Arthit Chaiwat Pongsak Teerawat Krit', 'Siriporn Malee Kanya Ploy Nattaya Pimchanok Suda Orathai Ratree Wanida Chanida Araya Pornthip Kamala',
        'Srisuk Saetang Boonmee Chaiyasit Thongchai Siriwan Wongsa Suksawat Charoensuk Jaidee Phromma Rattana Somboon Intharasuk Kaewmanee Thongdee Chantarat Panyawong Srisai Bunnak Khamphan Meesuk Sangthong Prasertsuk Wattana Duangjai Chaiyaporn Nakhon', [0.3, 3, 6, 4, 0.8, 0], true),
    IDN: p('Agus Budi Rizky Dimas Andi Bayu Eko Fajar Hendra Joko Arif Yoga Wahyu Reza', 'Dewi Putri Sari Ayu Ratna Fitri Indah Lestari Wulan Nur Rina Citra Mega Intan',
        'Santoso Wijaya Saputra Pratama Hidayat Kusuma Setiawan Nugroho Susanto Wibowo Gunawan Suryadi Hartono Permana Siregar Nasution Lubis Simanjuntak Rahmawan Kurniawan Firmansyah Maulana Purnomo Sutrisno Utomo Prasetyo Hakim Ramadhan', [0, 2, 6, 5, 1.2, 0.2], true),
    VIE: p('Minh Tuấn Dũng Hùng Quang Long Nam Đức Hải Khoa Phong Sơn Thành Việt', 'Linh Hương Trang Lan Mai Ngọc Thảo Hà Phương Yến Hạnh Nhung Quỳnh Vy',
        'Nguyễn Trần Phạm Hoàng Vũ Đặng Lê Phan Bùi Đỗ Hồ Ngô Dương Lý Đinh Trương Mai Đoàn Lương Cao Tạ Hà Lưu Phùng Châu Tô Triệu Thái', [1, 5, 5, 2, 0.3, 0], true),
    LAO: p('Phoumi Bounmy Khamla Somphone Souksavanh Vilay Sengdao Thongsavanh Kongkeo Anousone Bounthavy Phonesavanh Khamphet Sisouk', 'Noy Bouavanh Chanthala Manivone Souphaphone Phetsamone Khamla Vanida Dalavanh Sengdeuane Malaythong Viengkham Latsamy Thipphavanh',
        'Phommachanh Vongsa Keomany Sisavath Inthavong Souvannavong Chanthavong Phetsavong Xayavong Bounyavong Sengsavang Khounnavong Luangphakdy Soukaseum Thammavong Vongphachanh Douangchanh Phimmasone Rattanavong Sayasone Keovilay Boupha Sengdara Insixiengmay Phonsavath Silavong Manivong Chanthala', [0.3, 3, 6, 4, 0.6, 0], true),
    CAM: p('Sokha Dara Vichea Samnang Rithy Bunthoeun Piseth Sovann Kosal Makara Ratana Visal Veasna Chamroeun', 'Sophea Bopha Chanthy Sreymom Kunthea Phalla Rachana Socheata Theary Maly Sreypov Davy Leakhena Channary',
        'Sok Chea Keo Chan Chhay Heng Kim Ly Mao Meas Nhem Ouk Pen Phan Prak Sam Seng Sim So Sorn Tep Touch Uk Yim Chhim Khiev Nuon Chum', [0.2, 2, 5, 5, 1.2, 0.2], true),
    MYA: p('Aung Kyaw Zaw Min Htet Thura Ye Nay Myo Wai Phyo Hein Than Soe', 'Thiri Hnin Su Ei Khin May Nilar Moe Yamin Aye Phyu Zin Sandar Nandar',
        'Win Htun Kyaw Naing Oo Lwin Thein Maung Myint Aung Soe Tun Htay Hlaing Zaw Than Swe Latt Khaing Moe Ko Lin Htet Mon Thant Myat Nyunt Shwe', [0.2, 2, 6, 4.5, 1, 0], true),
    SRI: p('Kasun Dinesh Nuwan Chamara Sahan Tharindu Kavindu Isuru Ravindu Lahiru Chathura Dilshan Asela Pradeep', 'Nadeesha Dilani Sanduni Chathurika Ishara Hasini Amaya Tharushi Nimasha Kaveesha Sachini Dulani Hiruni Oshadi',
        'Perera Fernando Silva Jayasinghe Bandara Wickramasinghe Gunawardena Rajapaksha Dissanayake Herath Weerasinghe Karunaratne Senanayake Ekanayake Ratnayake Liyanage Mendis Kumara Samarasinghe Amarasinghe Wijesinghe Gamage Abeysekara Ranasinghe Peiris Jayawardena Weerakoon Selvarajah', [0, 0.4, 3, 6, 5, 1.4], true),
    BAN: p('Rakib Tanvir Sabbir Arif Mahmud Rafiq Shakil Nayeem Imran Sohel Jahid Mehedi Rubel Hasan', 'Sultana Nusrat Farzana Sabina Nasrin Shirin Taslima Rumana Ayesha Jannat Mim Sadia Tania Ruma',
        'Hossain Rahman Islam Chowdhury Ahmed Khan Akter Miah Uddin Sarkar Haque Karim Alam Begum Mondal Sheikh Talukder Bhuiyan Molla Biswas Das Roy Mahmud Siddique Kabir Hasan Sikder Khatun', [0, 0.6, 3, 6, 5, 1], true),
    NEP: p('Bikash Sunil Prakash Ramesh Suman Dipesh Roshan Nabin Santosh Kiran Anil Rajan Binod Sagar', 'Anita Sunita Sarita Puja Asmita Binita Kabita Manisha Rekha Sabina Laxmi Srijana Nisha Samjhana',
        'Gurung Thapa Shrestha Rai Tamang Magar Sherpa Karki Adhikari Poudel Bhandari Khadka Basnet KC Limbu Maharjan Bista Lama Acharya Koirala Ghimire Regmi Chaudhary Pun Rana Dahal Budhathoki Pradhan', [0.2, 2, 5, 5, 1.5, 0.1], true),
    GIB: p('James Daniel Michael Joseph Anthony Kyle Liam Julian Christian Mark Ethan Jayce Louis Adrian', 'Sarah Michelle Nicole Rebecca Natalie Kayleigh Emma Danielle Jade Tiana Carla Louise Megan Stephanie',
        'Bossano Garcia Chipolina Hernandez Montegriffo Caruana Picardo Olivero Celecia Santos Ballester Netto Walker Bosio Gomez Pons Victory Risso Parody Payas Barcelo Cruz Wood Duarte Sheriff Lopez Moreno Robba', SOUTH),
    TAN: p('Juma Hassan Salim Baraka Musa Daudi Emmanuel Joseph Hamisi Rashid Godfrey Frank Elia Rajabu', 'Neema Aisha Rehema Zawadi Mwajuma Upendo Halima Grace Asha Zainabu Happiness Tatu Subira Editha',
        'Mushi Massawe Kimaro Mrema Lyimo Mwakasege Swai Shayo Kessy Mollel Mbwambo Temba Msuya Mwakyusa Mwinyi Juma Mfinanga Komba Ngowi Sanga Chuma Mhagama Kileo Urassa Mbise Laizer Malisa Nyoni', AFRICA, true),
    RWA: p('Emmanuel Eric Jean Patrick Claude Innocent Aimé Olivier Fabrice Didier Thierry Egide Pacifique Blaise', 'Claudine Divine Alice Josiane Diane Yvonne Grace Solange Ange Chantal Clémence Nadège Sandrine Aline',
        'Habimana Niyonzima Uwimana Ndayishimiye Hakizimana Nkurunziza Bizimana Ndikumana Mugabo Irakoze Rutayisire Manirakiza Nsengiyumva Mugisha Uwase Iradukunda Nshimiyimana Tuyishime Ndayizeye Bigirimana Niyongabo Gatete Kayitesi Munyaneza Twagirayezu Ntirenganya Karangwa Nzeyimana', AFRICA, true),
    ETH: p('Dawit Abebe Tesfaye Yonas Getachew Bereket Solomon Henok Mulugeta Samuel Kidane Ermias Fikru Tariku', 'Hana Tigist Selamawit Meseret Bethlehem Genet Almaz Rahel Mahlet Eden Tsion Aster Helen Kidist',
        'Tadesse Bekele Haile Tesfaye Abebe Alemu Girma Kebede Mengistu Worku Desta Assefa Gebre Wolde Negash Lemma Mekonnen Tefera Demissie Ayele Tilahun Yilma Zewde Hailu Gebremariam Mulatu Shiferaw Teshome', AFRICA, true),
    LTU: p('Tomas Mantas Jonas Lukas Karolis Marius Darius Rokas Paulius Domantas Vytautas Justas Andrius Gediminas', 'Greta Ieva Laura Rūta Austėja Monika Ugnė Gabija Eglė Jurgita Simona Viktorija Karolina Emilija',
        'Petraitis Kazlauskas Balsys Butkus Norkus Mickus Rimkus Baltakis Norvaišas Vilkas Grigas Jankauskas Stankevičius Vasiliauskas Žukauskas Urbonas Navickas Ramanauskas Paulauskas Kavaliauskas Šimkus Sakalauskas Gudaitis Petrauskas Bagdonas Adomaitis Povilaitis Lukošius', PALE),
    LAT: p('Andris Jānis Mārtiņš Rihards Edgars Kristaps Artūrs Roberts Kaspars Raivis Toms Gatis Uldis Oskars', 'Liga Kristīne Anna Elīna Marta Inese Laura Agnese Zane Ilze Sintija Evita Madara Dace',
        'Kalniņš Bērziņš Ozols Liepiņš Jansons Vītols Krūmiņš Zariņš Eglītis Lācis Balodis Skuja Krastiņš Pētersons Dzenis Grīnbergs Zālītis Ozoliņš Freimanis Siliņš Apinis Straume Vilks Rozītis Kļaviņš Priede Gailis Āboliņš', PALE),
    EST: p('Kristjan Martin Rasmus Karl Siim Priit Tanel Markus Henri Taavi Mihkel Sander Joonas Kaarel', 'Liis Kadri Kristi Triin Mari Kertu Annika Laura Piret Helen Maarja Eliise Kätlin Grete',
        'Tamm Saar Sepp Kask Rebane Mägi Kukk Ilves Pärn Koppel Lepik Oja Raudsepp Kuusk Karu Luik Vaher Lepp Kallas Teder Põder Laur Jõgi Mets Rand Kivi Aas Uibo', PALE),
    SWE: p('Erik Lars Oskar Johan Anders Emil Axel Viktor Gustav Fredrik Linus Mattias Nils Albin', 'Emma Astrid Linnea Maja Karin Elsa Hanna Ebba Alva Wilma Frida Klara Sofia Tilda',
        'Andersson Johansson Nilsson Eriksson Karlsson Persson Svensson Gustafsson Lindberg Lindgren Engström Berglund Sandberg Forsberg Lundqvist Nyström Holmgren Ekström Sjöberg Wallin Hedlund Björk Åkesson Dahlberg Norling Ström Hallberg Öberg', PALE),
    DEN: p('Mikkel Magnus Henrik Jonas Emil Rasmus Frederik Mathias Søren Kasper Anders Tobias Nikolaj Jeppe', 'Ida Freja Signe Sofie Emma Laura Mathilde Caroline Cecilie Josefine Line Maja Kirstine Amalie',
        'Larsen Hansen Olsen Pedersen Nygaard Jensen Christensen Holm Lund Sørensen Thomsen Nielsen Andersen Rasmussen Madsen Kristensen Poulsen Mortensen Knudsen Jakobsen Mikkelsen Frandsen Bertelsen Bruun Kjær Skov Dam Winther', PALE),
    NOR: p('Lars Magnus Henrik Jonas Kristian Sondre Eirik Håkon Martin Ole Andreas Sindre Marius Vegard', 'Ingrid Nora Ida Hanna Sofie Silje Marte Kristine Thea Maren Emilie Tuva Solveig Hedda',
        'Hansen Olsen Larsen Berg Dahl Solberg Haugen Moen Strand Bakke Johansen Kristiansen Andreassen Halvorsen Hagen Lie Sæther Bråten Myhre Eide Tveit Nygård Brekke Aas Fossum Lunde Ruud Aune', PALE),
    ISL: p('Jón Gunnar Sigurður Ólafur Einar Aron Kristján Birkir Hannes Arnar Viðar Ragnar Daníel Bjarki', 'Guðrún Sigríður Anna Katrín Hildur Sara Birna Elín Ásta Eva Helga Þóra Kristín Lilja',
        'Jónsson Gunnarsson Sigurðsson Ólafsson Einarsson Kristjánsson Magnússon Stefánsson Guðmundsson Björnsson Árnason Helgason Pálsson Ragnarsson Halldórsson Þórsson Jóhannsson Bjarnason Sveinsson Karlsson Hauksson Arnarsson Haraldsson Eiríksson Ingason Þorsteinsson Baldursson Finnsson', PALE),
    PHI: p('Miguel Paolo Jose Marco Rafael Daniel Joshua Gabriel Ramon Carlo Luis Patrick Anton Nico', 'Maria Angela Kristine Bea Camille Joy Nicole Isabel Rica Sheila Patricia Grace Mika Ana',
        'Santos Reyes Cruz Bautista Ocampo Garcia Mendoza Torres Aquino Villanueva Ramos Castillo Mercado Salazar Navarro Domingo Pascual Dela_Cruz Manalo Soriano Tolentino Valdez Magno Panganiban Dizon Aguilar Lacson Robles', [0.4, 3, 6, 3, 0.6, 0], true),
    SGP: p('Wei_Jie Jun_Wei Marcus Daniel Ryan Faris Hafiz Jia_Hao Kelvin Benjamin Arjun Zhi_Hao Ethan Imran', 'Hui_Min Rachel Xin_Yi Nurul Priya Wan_Ting Samantha Jia_Yi Amanda Siti Cheryl Natalie Yi_Ling Sarah',
        'Tan Lim Lee Ng Wong Goh Chua Ong Koh Teo Chan Ang Yeo Tay Sim Low Seah Rahman Kumar Ismail Nair Pillai Toh Quek Heng Loh Chia Yusof', EAST, true),
    MGL: p('Bat Temüülen Ganbold Enkh Munkh Tömör Batbayar Erdene Altan Sükh Baatar Tuguldur Bilguun Anar', 'Oyuun Sarnai Nomin Bolormaa Altan Tsetseg Enkhjin Solongo Anu Khulan Munkh Zaya Uyanga Tuya',
        'Batbold Ganzorig Dorj Bold Enkhbat Gantulga Otgonbayar Purev Tserendorj Sukhbat Munkhbat Davaa Erdenebat Bayarsaikhan Chuluun Ganbaatar Narantsetseg Tumur Bat_Erdene Lkhagva Myagmar Byamba Nyam Sodnom Jargal Batsaikhan Damdin Altangerel', EAST, true),
    IRN: p('Reza Ali Hossein Mehdi Amir Saeed Navid Farhad Arash Kaveh Omid Behnam Milad Siavash', 'Zahra Maryam Sara Niloofar Fatemeh Shirin Parisa Leila Mina Azadeh Elham Nasrin Roya Mahsa',
        'Mohammadi Hosseini Ahmadi Karimi Moradi Rezaei Jafari Rahimi Ebrahimi Kazemi Sadeghi Ghasemi Hashemi Akbari Bagheri Heydari Mousavi Norouzi Asadi Shirazi Tehrani Salehi Nazari Azizi Farahani Safavi Haidari Amini', [1, 4, 6, 3, 0.5, 0], true),
    LEV: p('Karim Omar Rami Ziad Fadi Hadi Elias Samer Tarek Nabil Jad Khaled Anthony Marwan', 'Rana Maya Lina Nour Rima Dana Hala Yara Layal Farah Joelle Zeina Reem Tala',
        'Khoury Haddad Nassar Saleh Mansour Khalil Hamdan Aoun Najjar Shaheen Sayegh Maalouf Abbas Darwish Qasem Zaidan Barakat Rizk Farah Hijazi Al_Masri Tahan Saab Hourani Obeid Matar Abdallah Chahine', GULF, true),
    MELA: p('John Peter Moses Steven Paul Joseph Michael Kila Junior Albert Samson Tommy George Willie', 'Mary Ruth Joyce Anna Rose Grace Helen Naomi Lynette Dorothy Julie Margaret Esther Betty',
        'Kila Tau Wari Namaliu Kaupa Gavera Morea Vagi Aihi Maino Tari Kalo Bule Tabi Natapei Maelanga Ramo Oti Wale Kalsakau Lulei Manau Toua Siaguru Naime Wambi Kora Waipora', [0, 0, 0.4, 1.5, 4, 6], true),
    POLY: p('Teva Manu Tama Teariki Junior Tuatai Moana Ioane Tane Koro Heimana Tavita Ruben Papa', 'Moana Teuira Vaea Hinano Tiare Mere Ngametua Hereiti Lani Teremoana Vai Losa Mereana Tepaeru',
        'Tuiasosopo Marsters Tangaroa Napa Teariki Vakatini Tuara Matapo Tehei Teriitahi Maruhi Pere Vaipulu Talagi Pasisi Falaniko Tamatoa Kauvai Tupa Tama Puna Rio Mateo Pouono Tuiloma Fenua Hauata Teiho', PACIFIC, true),
};

/** Los países que comparten banco con un vecino. */
const SHARE: Record<string, string> = Object.fromEntries(Object.entries({
    BALK: 'CRO SRB SLO BIH MNE MKD', CZEM: 'SVK', RUS: 'BLR', ROU: 'MDA', FRA: 'LUX MON', ITA: 'MLT', GRE: 'CYP', ESP: 'AND',
    LATAM: 'COL VEN PER MEX ECU BOL CRC GUA PAN ESA HON NCA DOM CUB PUR', CARIB: 'JAM TTO BAR GUY BER CAY BAH SVG LCA SKN', MAG: 'MAR TUN LBA', EGY: 'SUD', WAF: 'NGR GHA SLE LBR GAM', CAF: 'CMR MLI BFA TOG BEN NIG COD CGO GAB CHA GUI',
    SEN: 'MTN', RWA: 'BDI', SAF: 'BOT SWZ LES MWI', LUSO: 'MOZ ANG', MAS: 'BRU', CHN: 'TPE MAC', UAE: 'QAT KSA KUW BRN OMA', LEV: 'LBN JOR SYR IRQ', IRN: 'AFG', KAZM: 'UZB KGZ',
    MELA: 'PNG SOL VAN NCL', POLY: 'COK NIU TAH ASA TUV GUM', IND: 'MRI SEY',
}).flatMap(([k, l]) => l.split(' ').filter(Boolean).map((q) => [q, k])));
/** El banco de nombres de un país. */
export const folkOf = (code: string): People => PEOPLE[code] ?? PEOPLE[SHARE[code]] ?? PEOPLE.ARG;
/** Todos los países con nombres. */
export const CODES = [...Object.keys(PEOPLE), ...Object.keys(SHARE)];
export const known = (code: string) => !!(PEOPLE[code] ?? PEOPLE[SHARE[code]]);
/** Los apellidos según el género: Ivanov, Ivanova; Novák, Nováková. */
const SLAV = new Set(['RUS', 'BUL', 'BLR', 'KAZM', 'UZB', 'KGZ']), cache = new Map<string, string[]>();
/** Donde el apellido de la mujer termina distinto. */
const FEM: Record<string, (q: string) => string> = {
    LTU: (q) => q.replace(/(as|is|us|ys)$/, (e) => ({ as: 'aitė', is: 'ytė', us: 'utė', ys: 'ytė' })[e]!),
    LAT: (q) => q.replace(/ņš$/, 'ņa').replace(/is$/, 'e').replace(/s$/, 'a'),
    ISL: (q) => q.replace(/son$/, 'dóttir'),
};
export function lastNames(code: string, gender: 'f' | 'm'): string[] {
    const key = code + gender, hit = cache.get(key); if (hit) return hit;
    const l = code === 'KAZ' && gender === 'm' ? PEOPLE.KAZM.last : code === 'CZE' && gender === 'm' ? PEOPLE.CZEM.last : code === 'SVK' && gender === 'f' ? PEOPLE.CZE.last : folkOf(code).last;
    const out = enGenero(code, gender, l);
    cache.set(key, out); return out;
}
const enGenero = (code: string, gender: 'f' | 'm', l: string[]) => {
    const out = SLAV.has(code) && gender === 'f' ? l.map((q) => (/(ov|ev|in)$/.test(q) ? `${q}a` : q)) : l;
    return gender === 'f' && FEM[code] ? out.map(FEM[code]) : out;
};
const anchos = new Map<string, string[]>();
/** Todos los apellidos de un país: los de siempre y los del banco largo de su idioma. De acá salen los que se ven. */
export function moreLasts(code: string, gender: 'f' | 'm'): string[] {
    const key = code + gender, hit = anchos.get(key); if (hit) return hit;
    const big = LARGOS.get(code) ?? (PEOPLE[code] ? undefined : LARGOS.get(SHARE[code])), few = lastNames(code, gender), out = big ? [...new Set([...few, ...enGenero(code, gender, big)])] : few;
    anchos.set(key, out); return out;
}

/** Los clubes profesionales por país. Lo que no figura es argentino. */
const PRO: Record<string, string> = {
    FRA: 'stade-toulousain union-bordeaux-begles stade-rochelais rc-toulon racing-92 asm-clermont castres-olympique stade-francais lou-rugby montpellier section-paloise aviron-bayonnais provence-rugby oyonnax usa-perpignan rc-vannes colomiers-rugby ca-brive fc-grenoble biarritz-olympique valence-romans su-agen as-beziers rc-narbonnais us-montauban us-dax uson-nevers soyaux-angouleme-xv stade-aurillacois nissa-rugby',
    IRL: 'leinster munster ulster connacht', NZL: 'crusaders chiefs hurricanes blues highlanders',
    ENG: 'saracens northampton-saints bath bristol-bears leicester-tigers harlequins sale-sharks exeter-chiefs gloucester newcastle-red-bulls',
    JPN: 'saitama-wild-knights toshiba-brave-lupus-tokyo kubota-spears yokohama-canon-eagles tokyo-sungoliath kobelco-kobe-steelers toyota-verblitz shizuoka-bluerevs urayasu-d-rocks blackrams-tokyo mie-honda-heat mitsubishi-sagamihara-dynaboars green-rockets-tokatsu kyuden-voltex shimizu-koto-blue-sharks toyota-industries-shuttles-aichi kamaishi-seawaves hanazono-kintetsu-liners hino-red-dolphins redhurricanes-osaka',
    SCO: 'glasgow-warriors edinburgh-rugby', RSA: 'bulls stormers sharks lions blue-bulls western-province natal-sharks golden-lions free-state-cheetahs pumas griquas boland-kavaliers', AUS: 'brumbies reds waratahs western-force', WAL: 'ospreys cardiff-rugby scarlets dragons', ITA: 'benetton-treviso zebre-parma', FIJ: 'fijian-drua', TGA: 'moana-pasifika',
    ESP: 'iberos', POR: 'lusitanos', ROU: 'lobos-de-rumania', CZE: 'guerreros-de-bohemia', BEL: 'diablos-de-bruselas', NED: 'delta-xv', GEO: 'black-lion',
    URU: 'penarol-rugby', CHI: 'selknam', PAR: 'yacare-xv', USA: 'chicago-hounds california-legion new-england-free-jacks old-glory-dc seattle-seawolves',
};
/** Franquicias femeninas que juegan una liga de otro país, o entre varios. */
const WOMEN_AWAY: Record<string, string> = { 'auf-fijian-drua': 'FIJ', 'cef-wolfhounds': 'IRL', 'cef-clovers': 'IRL', 'cef-gwalia-lightning': 'WAL', 'cef-brython-thunder': 'WAL', 'cef-glasgow-warriors': 'SCO', 'cef-edinburgh': 'SCO' };
const HOME = new Map([...Object.entries(WOMEN_AWAY), ...Object.entries(PRO).flatMap(([k, l]) => l.split(' ').map((id): [string, string] => [`club-${id}`, k])), ...[...Object.values(PAST), VINTAGE_TEAMS].flatMap((l) => Object.entries(l).map(([id, q]): [string, string] => [id, q.land]))]);
/** Los clubes de las ligas de afuera lo llevan al principio del id. */
const NEAR: Record<string, string> = {
    uy: 'URU', cl: 'CHI', br: 'BRA', py: 'PAR', co: 'COL', pe: 'PER', bo: 'BOL', ec: 'ECU', ve: 'VEN', cr: 'CRC', gt: 'GUA', mx: 'MEX', es: 'ESP', ef: 'ESP', pt: 'POR', fr: 'FRA', ffr: 'FRA', en: 'ENG', fen: 'ENG', za: 'RSA', it: 'ITA', ie: 'IRL', wa: 'WAL', sc: 'SCO',
    de: 'GER', pl: 'POL', ge: 'GEO', ru: 'RUS', au: 'AUS', cz: 'CZE', ro: 'ROU', be: 'BEL', nl: 'NED',
    us: 'USA', ca: 'CAN', tt: 'TTO', nz: 'NZL', fj: 'FIJ', ch: 'SUI', se: 'SWE', dk: 'DEN', no: 'NOR', at: 'AUT', hu: 'HUN', ua: 'UKR', hr: 'CRO', si: 'SLO', rs: 'SRB', lt: 'LTU', il: 'ISR',
    jp: 'JPN', hk: 'HKG', lk: 'SRI', kr: 'KOR', ae: 'UAE', bh: 'BRN', qa: 'QAT', ke: 'KEN', ug: 'UGA', na: 'NAM', zm: 'ZAM', mg: 'MAD', bw: 'BOT', ng: 'NGR', ws: 'SAM', pg: 'PNG', mn: 'MGL', ky: 'CAY', fi: 'FIN', bg: 'BUL',
    auf: 'AUS', nzf: 'NZL', scf: 'SCO', waf: 'WAL', nlf: 'NED', bef: 'BEL', def: 'GER', sef: 'SWE', chf: 'SUI', ptf: 'POR', plf: 'POL', czf: 'CZE', dkf: 'DEN', nof: 'NOR', ruf: 'RUS', jpf: 'JPN', hkf: 'HKG', aef: 'UAE', caf: 'CAN', ugf: 'UGA', mgf: 'MAD', usf: 'USA', zaf: 'RSA', itf: 'ITA', ief: 'IRL', brf: 'BRA', clf: 'CHI',
};
/** El país de un equipo: las selecciones lo llevan en el id. */
export function countryOf(id: string, group: string): string {
    const code = group === 'sel' ? id.split('-').pop()!.toUpperCase() : HOME.get(id) ?? NEAR[id.slice(0, id.indexOf('-'))] ?? 'ARG';
    return known(code) ? code : 'ARG';
}
/** De dónde vienen los de afuera en un club profesional. */
export const ABROAD = ['NZL', 'RSA', 'ARG', 'FIJ', 'AUS', 'SAM', 'TGA', 'ENG', 'GEO', 'FRA'];

/** Dónde compite cada país para llegar a un Mundial. */
export type Continent = 'Europa' | 'África' | 'Asia' | 'Oceanía' | 'América';
const LANDS: Record<Continent, string> = {
    Europa: 'IRL FRA ENG SCO ITA WAL GEO POR ESP ROU BEL GER NED SUI AUT POL CZE RUS UKR SWE DEN NOR FIN LTU LAT EST CRO SRB SLO SVK BIH MNE MKD BUL HUN MDA BLR LUX MLT ISR CYP GRE TUR AND MON ISL GIB',
    África: 'RSA KEN NAM ZIM ALG UGA CIV SEN ZAM EGY MAD MAR TUN NGR GHA CMR BOT SWZ LES TAN RWA BDI MLI BFA TOG BEN NIG MTN COD CGO GAB CHA GUI GAM SLE LBR MRI SEY MOZ ANG ETH LBA SUD MWI',
    Asia: 'JPN HKG KOR UAE MAS CHN KAZ IND PAK SRI PHI SGP THA TPE QAT KSA IRN LBN JOR SYR IRQ KUW BRN OMA UZB KGZ MGL IDN LAO CAM VIE MYA BRU MAC NEP BAN AFG',
    Oceanía: 'NZL AUS FIJ SAM TGA PNG SOL VAN COK NIU TAH ASA TUV NCL GUM',
    América: 'ARG URU USA CHI CAN BRA PAR COL VEN PER MEX ECU BOL CRC GUA PAN ESA HON NCA DOM CUB PUR JAM TTO BAR GUY BER CAY BAH SVG LCA CUW SKN',
};
export const CONTINENTS = Object.keys(LANDS) as Continent[];
const PLACE = new Map(CONTINENTS.flatMap((k) => LANDS[k].split(' ').map((q): [string, Continent] => [q, k])));
export const continentOf = (code: string): Continent => PLACE.get(code) ?? 'América';
