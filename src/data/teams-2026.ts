import type { TeamGroup, StickerItem } from '../types/sticker';

interface TeamDef {
  code: string;
  name: string;
  flag: string;
  line: number;
  col: number;
  players: string[];
}

export const TEAMS_2026_MATRIX: TeamDef[] = [
  // L1
  {
    code: 'MEX', name: 'México', flag: '🇲🇽', line: 1, col: 1,
    players: ['Emblema México', 'Luis Malagón', 'Johan Vasquez', 'Jorge Sánchez', 'Cesar Montes', 'Jesus Gallardo', 'Israel Reyes', 'Diego Lainez', 'Carlos Rodriguez', 'Edson Alvarez', 'Orbelin Pineda', 'Marcel Ruiz', 'Foto Oficial México', 'Érick Sánchez', 'Hirving Lozano', 'Santiago Giménez', 'Raúl Jiménez', 'Alexis Vega', 'Roberto Alvarado', 'Cesar Huerta']
  },
  {
    code: 'CAN', name: 'Canadá', flag: '🇨🇦', line: 1, col: 2,
    players: ['Emblema Canadá', 'Dayne St.Clair', 'Alphonso Davies', 'Alistair Johnston', 'Samuel Adekugbe', 'Richie Laryea', 'Derek Cornelius', 'Moïse Bombito', 'Kamal Miller', 'Stephen Eustáquio', 'Ismaël Koné', 'Jonathan Osorio', 'Foto Oficial Canadá', 'Jacob Shaffelburg', 'Mathieu Choinière', 'Niko Sigur', 'Tajon Buchanan', 'Liam Millar', 'Cyle Larin', 'Jonathan David']
  },
  {
    code: 'BRA', name: 'Brasil', flag: '🇧🇷', line: 1, col: 3,
    players: ['Emblema Brasil', 'Alisson', 'Bento', 'Marquinhos', 'Éder Militão', 'Gabriel Magalhães', 'Danilo', 'Wesley', 'Lucas Paquetá', 'Casemiro', 'Bruno Guimarães', 'Luiz Henrique', 'Foto Oficial Brasil', 'Vinicius Júnior', 'Rodrygo', 'João Pedro', 'Matheus Cunha', 'Gabriel Martinelli', 'Raphinha', 'Estévão']
  },
  {
    code: 'USA', name: 'Estados Unidos', flag: '🇺🇸', line: 1, col: 4,
    players: ['Emblema EUA', 'Math Freese', 'Chris Richards', 'Tim Ream', 'Mark McKenzie', 'Alex Freeman', 'Antonee Robinson', 'Tyler Adams', 'Tanner Tessmann', 'Weston McKennie', 'Christian Roldan', 'Timothy Weah', 'Foto Oficial EUA', 'Diego Luna', 'Malik Tillman', 'Christian Pulisic', 'Brenden Aaronson', 'Ricardo Pepi', 'Haji Wright', 'Folarin Balogun']
  },
  {
    code: 'GER', name: 'Alemanha', flag: '🇩🇪', line: 1, col: 5,
    players: ['Emblema Alemanha', 'Marc-André ter Stegen', 'Jonathan Tah', 'David Raum', 'Nico Schlotterbeck', 'Antonio Rüdiger', 'Waldemar Anton', 'Ridle Baku', 'Maximilian Mittelstadt', 'Joshua Kimmich', 'Florian Wirtz', 'Felix Nmecha', 'Foto Oficial Alemanha', 'Leon Goretzka', 'Jamal Musiala', 'Serge Gnabry', 'Kai Havertz', 'Leroy Sane', 'Karim Adeyemi', 'Nick Woltemade']
  },
  {
    code: 'NED', name: 'Holanda', flag: '🇳🇱', line: 1, col: 6,
    players: ['Emblema Holanda', 'Bart Verbruggen', 'Virgil van Dijk', 'Micky van de Ven', 'Jurrien Timber', 'Denzel Dumfries', 'Nathan Aké', 'Jeremie Frimpong', 'Jan Paul van Hecke', 'Tijjani Reijnders', 'Ryan Gravenberch', 'Teun Koopmeiners', 'Foto Oficial Holanda', 'Frenkie de Jong', 'Xavi Simons', 'Justin Kluivert', 'Memphis Depay', 'Donyell Malen', 'Wout Weghorst', 'Cody Gakpo']
  },
  {
    code: 'BEL', name: 'Bélgica', flag: '🇧🇪', line: 1, col: 7,
    players: ['Emblema Bélgica', 'Thibaut Courtois', 'Arthur Theate', 'Timothy Castagne', 'Zeno Debast', 'Brandon Mechele', 'Maxim De Cuyper', 'Thomas Meunier', 'Youri Tielemans', 'Amadou Onana', 'Nicolas Raskin', 'Alexis Saelemaekers', 'Foto Oficial Bélgica', 'Hans Vanaken', 'Kevin De Bruyne', 'Jérémy Doku', 'Charles De Ketelaere', 'Leandro Trossard', 'Loïs Openda', 'Romelu Lukaku']
  },
  {
    code: 'ESP', name: 'Espanha', flag: '🇪🇸', line: 1, col: 8,
    players: ['Emblema Espanha', 'Unai Simon', 'Robin Le Normand', 'Aymeric Laporte', 'Dean Huijsen', 'Pedro Porro', 'Dani Carvajal', 'Marc Cucurella', 'Martín Zubimendi', 'Rodri', 'Pedri', 'Fabian Ruiz', 'Foto Oficial Espanha', 'Mikel Merino', 'Lamine Yamal', 'Dani Olmo', 'Nico Williams', 'Ferran Torres', 'Álvaro Morata', 'Mikel Oyarzabal']
  },

  // L2
  {
    code: 'RSA', name: 'África do Sul', flag: '🇿🇦', line: 2, col: 1,
    players: ['Emblema África do Sul', 'Ronwen Williams', 'Sipho Chaine', 'Aubrey Modiba', 'Samukele Kabini', 'Mbekezeli Mbokazi', 'Khulumani Ndamane', 'Siyabonga Ngezana', 'Khuliso Mudau', 'Nkosinathi Sibisi', 'Teboho Mokoena', 'Thalente Mbatha', 'Foto Oficial África do Sul', 'Bathusi Aubaas', 'Yaya Sithole', 'Sipho Mbule', 'Lyle Foster', 'Iqraam Rayners', 'Mohau Nkota', 'Oswin Appollis']
  },
  {
    code: 'BIH', name: 'Bósnia e Herzegovina', flag: '🇧🇦', line: 2, col: 2,
    players: ['Emblema Bósnia', 'Nikola Vasilj', 'Amer Dedic', 'Sead Kolasinac', 'Tarik Muharemovic', 'Nihad Mujakic', 'Nikola Katic', 'Amir Hadziahmetovic', 'Benjamin Tahirovic', 'Armin Gigovic', 'Ivan Sunjic', 'Ivan Basic', 'Foto Oficial Bósnia', 'Dzenis Burnic', 'Esmir Bajraktarevic', 'Amar Memic', 'Ermedin Demirovic', 'Edin Dzeko', 'Samed Bazdar', 'Haris Tabakovic']
  },
  {
    code: 'MAR', name: 'Marrocos', flag: '🇲🇦', line: 2, col: 3,
    players: ['Emblema Marrocos', 'Yassine Bounou', 'Munir El Kajoui', 'Achraf Hakimi', 'Noussair Mazraoui', 'Nayef Aguerd', 'Roman Saiss', 'Jawad El Yamio', 'Adam Masina', 'Sofyan Amrabat', 'Azzedine Ounahi', 'Eliesse Ben Seghir', 'Foto Oficial Marrocos', 'Bilal El Khannouss', 'Ismael Saibari', 'Youssef En-Nesyri', 'Abde Ezzalzouli', 'Soufiane Rahimi', 'Brahim Diaz', 'Ayoub El Kaabi']
  },
  {
    code: 'PAR', name: 'Paraguai', flag: '🇵🇾', line: 2, col: 4,
    players: ['Emblema Paraguai', 'Roberto Fernandez', 'Orlando Gill', 'Gustavo Gomez', 'Fabián Balbuena', 'Juan José Cáceres', 'Omar Alderete', 'Junior Alonso', 'Mathías Villasanti', 'Diego Gomez', 'Damián Bobadilla', 'Andres Cubas', 'Foto Oficial Paraguai', 'Matias Galarza Fonda', 'Julio Enciso', 'Alejandro Romero Gamarra', 'Miguel Almirón', 'Ramon Sosa', 'Angel Romero', 'Antonio Sanabria']
  },
  {
    code: 'CUW', name: 'Curaçao', flag: '🇨🇼', line: 2, col: 5,
    players: ['Emblema Curaçao', 'Eloy Room', 'Armando Obispo', 'Sherel Floranus', 'Jurien Gaari', 'Joshua Brenet', 'Roshon Van Eijma', 'Shurandy Sambo', 'Livano Comenencia', 'Godfried Roemeratoe', 'Juninho Bacuna', 'Leandro Bacuna', 'Foto Oficial Curaçao', 'Tahith Chong', 'Kenji Gorre', 'Jearl Margaritha', 'Jurgen Locadia', 'Jeremy Antonisse', 'Gervane Kastaneer', 'Sontje Hansen']
  },
  {
    code: 'JPN', name: 'Japão', flag: '🇯🇵', line: 2, col: 6,
    players: ['Emblema Japão', 'Zion Suzuki', 'Henry Heroki Mochizuki', 'Ayumu Seko', 'Junnosuke Suzuki', 'Shogo Taniguchi', 'Tsuyoshi Watanabe', 'Kaishu Sano', 'Yuki Soma', 'Ao Tanaka', 'Daichi Kamada', 'Takefusa Kubo', 'Foto Oficial Japão', 'Ritsu Doan', 'Keito Nakamura', 'Takumi Minamino', 'Shuto Machino', 'Junya Ito', 'Koki Ogawa', 'Ayase Ueda']
  },
  {
    code: 'EGY', name: 'Egito', flag: '🇪🇬', line: 2, col: 7,
    players: ['Emblema Egito', 'Mohamed El Shenawy', 'Mohamed Hany', 'Mohamed Hamdy', 'Yasser Ibrahim', 'Khaled Sobhi', 'Ramy Rabia', 'Hossam Abdelmaguid', 'Ahmed Fatouh', 'Marwan Attia', 'Zizo', 'Hamdy Fathy', 'Foto Oficial Egito', 'Mohamed Lasheen', 'Emam Ashour', 'Osama Faisal', 'Mohamed Salah', 'Mostafa Mohamed', 'Trezeguet', 'Omar Marmoush']
  },
  {
    code: 'CPV', name: 'Cabo Verde', flag: '🇨🇻', line: 2, col: 8,
    players: ['Emblema Cabo Verde', 'Vozinha', 'Logan Costa', 'Pico', 'Diney', 'Steven Moreira', 'Wagner Pina', 'Joao Paulo', 'Yannick Semedo', 'Kevin Pina', 'Patrick Andrade', 'Jamiro Monteiro', 'Foto Oficial Cabo Verde', 'Deroy Duarte', 'Garry Rodrigues', 'Jovane Cabral', 'Ryan Mendes', 'Dailon Livramento', 'Willy Semedo', 'Bebe']
  },

  // L3
  {
    code: 'KOR', name: 'Coreia do Sul', flag: '🇰🇷', line: 3, col: 1,
    players: ['Emblema Coreia do Sul', 'Hyeon-woo Jo', 'Seung-Gyu Kim', 'Min-jae Kim', 'Yu-min Cho', 'Young-woo Seol', 'Han-beom Lee', 'Tae-seok Lee', 'Myung-jae Lee', 'Jae-sung Lee', 'In-beom Hwang', 'Kang-in Lee', 'Foto Oficial Coreia', 'Seung-ho Paik', 'Jens Castrop', 'Dong-gyeong Lee', 'Gue-sung Cho', 'Heung-min Son', 'Hee-chan Hwang', 'Hyeon-Gyu Oh']
  },
  {
    code: 'QAT', name: 'Catar', flag: '🇶🇦', line: 3, col: 2,
    players: ['Emblema Catar', 'Meshaal Barsham', 'Sultan Albrake', 'Lucas Mendes', 'Homam Ahmed', 'Boualem Khoukhi', 'Pedro Miguel', 'Tarek Salman', 'Mohamed Al-Mannai', 'Karim Boudiaf', 'Assim Madibo', 'Ahmed Fatehi', 'Foto Oficial Catar', 'Mohammed Waad', 'Abdulaziz Hatem', 'Hassan Al-Haydos', 'Edmilson Junior', 'Akram Hassan Afif', 'Ahmed Al Ganehi', 'Almoez Ali']
  },
  {
    code: 'HAI', name: 'Haiti', flag: '🇭🇹', line: 3, col: 3,
    players: ['Emblema Haiti', 'Johny Placide', 'Carlens Arcus', 'Martin Expérience', 'Jean-Kevin Duverne', 'Ricardo Adé', 'Duke Lacroix', 'Garven Metusala', 'Hannes Delcroix', 'Leverton Pierre', 'Danley Jean Jacques', 'Jean-Ricner Bellegarde', 'Foto Oficial Haiti', 'Christopher Attys', 'Derrick Etienne Jr', 'Josue Casimir', 'Ruben Providence', 'Duckens Nazon', 'Louicius Deedson', 'Frantzdy Pierrot']
  },
  {
    code: 'AUS', name: 'Austrália', flag: '🇦🇺', line: 3, col: 4,
    players: ['Emblema Austrália', 'Mathew Ryan', 'Joe Gauci', 'Harry Souttar', 'Alessandro Circati', 'Jordan Bos', 'Aziz Behich', 'Cameron Burgess', 'Lewis Miller', 'Milos Degenek', 'Jackson Irvine', 'Riley McGree', 'Foto Oficial Austrália', 'Aiden O\'Neill', 'Connor Metcalfe', 'Patrick Yazbek', 'Craig Goodwin', 'Kusini Vengi', 'Nestory Irankunda', 'Mohamed Touré']
  },
  {
    code: 'CIV', name: 'Costa do Marfim', flag: '🇨🇮', line: 3, col: 5,
    players: ['Emblema Costa do Marfim', 'Yahia Fofana', 'Ghislain Konan', 'Wilfried Singo', 'Odilon Kossounou', 'Evan Ndicka', 'Willy Boly', 'Emmanuel Agbadou', 'Ousmane Diomande', 'Franck Kessie', 'Seko Fofana', 'Ibrahim Sangare', 'Foto Oficial Costa do Marfim', 'Jean-Philippe Gbamin', 'Amad Diallo', 'Sébastien Haller', 'Simon Adingra', 'Yan Diomande', 'Evann Guessand', 'Oumar Diakite']
  },
  {
    code: 'SWE', name: 'Suécia', flag: '🇸🇪', line: 3, col: 6,
    players: ['Emblema Suécia', 'Victor Johansson', 'Isak Hien', 'Gabriel Gudmundsson', 'Emil Holm', 'Victor Nilsson Lindelöf', 'Gustaf Lagerbielke', 'Lucas Bergvall', 'Hugo Larsson', 'Jesper Karlström', 'Yasin Ayari', 'Mattias Svanberg', 'Foto Oficial Suécia', 'Daniel Svensson', 'Ken Sema', 'Roony Bardghji', 'Dejan Kulusevski', 'Anthony Elanga', 'Alexander Isak', 'Viktor Gyökeres']
  },
  {
    code: 'IRN', name: 'Irã', flag: '🇮🇷', line: 3, col: 7,
    players: ['Emblema Irã', 'Alireza Beiranvand', 'Morteza Pouraliganji', 'Ehsan Hajsafi', 'Milad Mohammadi', 'Shojae Khalilzadeh', 'Ramin Rezaeian', 'Hossein Kanaani', 'Sadegh Moharrami', 'Saleh Hardani', 'Saeed Ezatolahi', 'Saman Ghoddos', 'Foto Oficial Irã', 'Omid Noorafkan', 'Roozbeh Cheshmi', 'Mohammad Mohebi', 'Sardar Azmoun', 'Mehdi Taremi', 'Alireza Jahanbakhsh', 'Ali Gholizadeh']
  },
  {
    code: 'KSA', name: 'Arábia Saudita', flag: '🇸🇦', line: 3, col: 8,
    players: ['Emblema Arábia Saudita', 'Nawaf Alaqidi', 'Abdulrahman Al-Sanbi', 'Saud Abdulhamid', 'Nawaf Bouwashl', 'Jihad Thakri', 'Moteb Al-Harbi', 'Hassan Altambakti', 'Musab Aljuwayr', 'Ziyad Aljohani', 'Abdullah Alkhaibari', 'Nasser Aldawsari', 'Foto Oficial Arábia', 'Saleh Abu Alshamat', 'Marwan Alsahafi', 'Salem Aldawsari', 'Abdulrahman Al-Aboud', 'Feras Akbrikan', 'Saleh Alshehri', 'Abdullah Al-Hamdan']
  },

  // L4
  {
    code: 'CZE', name: 'Tchéquia', flag: '🇨🇿', line: 4, col: 1,
    players: ['Emblema Tchéquia', 'Matej Kovar', 'Jindrich Stanek', 'Ladislav Krejci', 'Vladimir Coufal', 'Jaroslav Zeleny', 'Tomas Holes', 'David Zima', 'Michal Sadilek', 'Lukas Provod', 'Lukas Cerv', 'Tomas Soucek', 'Foto Oficial Tchéquia', 'Pavel Sulc', 'Matej Vydra', 'Vasil Kusej', 'Tomas Chory', 'Vaclav Cerny', 'Adam Hlozek', 'Patrik Schick']
  },
  {
    code: 'SUI', name: 'Suíça', flag: '🇨🇭', line: 4, col: 2,
    players: ['Emblema Suíça', 'Gregor Kobel', 'Yvon Mvogo', 'Manuel Akanji', 'Ricardo Rodriguez', 'Nico Elvedi', 'Aurèle Amenda', 'Silvan Widmer', 'Granit Xhaka', 'Denis Zakaria', 'Remo Freuler', 'Fabian Rieder', 'Foto Oficial Suíça', 'Ardon Jashari', 'Johan Manzambi', 'Michel Aebischer', 'Breel Embolo', 'Ruben Vargas', 'Dan Ndoye', 'Zeki Amdouni']
  },
  {
    code: 'SCO', name: 'Escócia', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', line: 4, col: 3,
    players: ['Emblema Escócia', 'Angus Gunn', 'Jack Hendry', 'Kieran Tierney', 'Aaron Hickey', 'Andrew Robertson', 'Scott McKenna', 'John Souttar', 'Anthony Ralston', 'Grant Hanley', 'Scott McTominay', 'Billy Gilmour', 'Foto Oficial Escócia', 'Lewis Ferguson', 'Ryan Christie', 'Kenny McLean', 'John McGinn', 'Lyndon Dykes', 'Che Adams', 'Ben Doak']
  },
  {
    code: 'TUR', name: 'Turquia', flag: '🇹🇷', line: 4, col: 4,
    players: ['Emblema Turquia', 'Ugurcan Cakir', 'Mert Muldur', 'Zeki Celik', 'Abdulkerim Bardakci', 'Caglar Soyuncu', 'Merih Demiral', 'Ferdi Kadioglu', 'Kaan Ayhan', 'Ismail Yuksek', 'Hakan Calhanoglu', 'Orkun Kokcu', 'Foto Oficial Turquia', 'Arda Guler', 'Irfan Can Kahveci', 'Yunus Akgun', 'Can Uzun', 'Baris Alper Yilmaz', 'Kerem Akturkoglu', 'Kenan Yildiz']
  },
  {
    code: 'ECU', name: 'Equador', flag: '🇪🇨', line: 4, col: 5,
    players: ['Emblema Equador', 'Hernán Galíndez', 'Gonzalo Valle', 'Piero Hincapié', 'Pervis Estupiñán', 'Willian Pacho', 'Ángelo Preciado', 'Joel Ordóñez', 'Moises Caicedo', 'Alan Franco', 'Kendry Paez', 'Pedro Vite', 'Foto Oficial Equador', 'John Yeboah', 'Leonardo Campana', 'Gonzalo Plata', 'Nilson Angulo', 'Alan Minda', 'Kevin Rodriguez', 'Enner Valencia']
  },
  {
    code: 'TUN', name: 'Tunísia', flag: '🇹🇳', line: 4, col: 6,
    players: ['Emblema Tunísia', 'Bechir Ben Said', 'Aymen Dahmen', 'Yan Valery', 'Montassar Talbi', 'Yassine Meriah', 'Ali Abdi', 'Dylan Bronn', 'Ellyes Skhiri', 'Aissa Laidouni', 'Ferjani Sassi', 'Mohamed Ali Ben Romdhane', 'Foto Oficial Tunísia', 'Hannibal Mejbri', 'Elias Achouri', 'Elias Saad', 'Hazem Mastouri', 'Ismael Gharbi', 'Sayfallah Ltaief', 'Naim Sliti']
  },
  {
    code: 'NZL', name: 'Nova Zelândia', flag: '🇳🇿', line: 4, col: 7,
    players: ['Emblema Nova Zelândia', 'Max Crocombe Payne', 'Alex Paulsen', 'Michael Boxall', 'Liberato Cacace', 'Tim Payne', 'Tyler Bindon', 'Francis de Vries', 'Finn Surman', 'Joe Bell', 'Sarpreet Singh', 'Ryan Thomas', 'Foto Oficial N. Zelândia', 'Matthew Garbett', 'Marko Stamenić', 'Ben Old', 'Chris Wood', 'Elijah Just', 'Callum McCowatt', 'Kosta Barbarouses']
  },
  {
    code: 'URU', name: 'Uruguai', flag: '🇺🇾', line: 4, col: 8,
    players: ['Emblema Uruguai', 'Sergio Rochet', 'Santiago Mele', 'Ronald Araujo', 'José María Giménez', 'Sebastian Caceres', 'Mathias Olivera', 'Guillermo Varela', 'Nahitan Nandez', 'Federico Valverde', 'Giorgian De Arrascaeta', 'Rodrigo Bentancur', 'Foto Oficial Uruguai', 'Manuel Ugarte', 'Nicolás de la Cruz', 'Maxi Araujo', 'Darwin Núñez', 'Federico Viñas', 'Rodrigo Aguirre', 'Facundo Pellistri']
  },

  // L5
  {
    code: 'FRA', name: 'França', flag: '🇫🇷', line: 5, col: 1,
    players: ['Emblema França', 'Mike Maignan', 'Theo Hernandez', 'William Saliba', 'Jules Kounde', 'Ibrahima Konate', 'Dayot Upamecano', 'Lucas Digne', 'Aurélien Tchouaméni', 'Eduardo Camavinga', 'Manu Kone', 'Adrien Rabiot', 'Foto Oficial França', 'Michael Olise', 'Ousmane Dembele', 'Bradley Barcola', 'Désiré Doué', 'Kingsley Coman', 'Hugo Ekitike', 'Kylian Mbappe']
  },
  {
    code: 'IRQ', name: 'Iraque', flag: '🇮🇶', line: 5, col: 2,
    players: ['Emblema Iraque', 'Jalal Hassan', 'Rebin Sulaka', 'Hussein Ali', 'Akam Hashem', 'Merchas Doski', 'Zaid Tahseen', 'Manaf Younis', 'Zidane Iqbal', 'Amir Al-Ammari', 'Ibrahim Bavesh', 'Ali Jasim', 'Foto Oficial Iraque', 'Youssef Amyn', 'Aimar Sher', 'Marko Farji', 'Osama Rashid', 'Ali Al-Hamadi', 'Aymen Hussein', 'Mohanad Ali']
  },
  {
    code: 'ARG', name: 'Argentina', flag: '🇦🇷', line: 5, col: 3,
    players: ['Emblema Argentina', 'Emiliano Martinez', 'Nahuel Molina', 'Cristian Romero', 'Nicolas Otamendi', 'Nicolas Tagliafico', 'Leonardo Balerdi', 'Enzo Fernandez', 'Alexis Mac Allister', 'Rodrigo De Paul', 'Exequiel Palacios', 'Leandro Paredes', 'Foto Oficial Argentina', 'Nico Paz', 'Franco Mastantuono', 'Nico Gonzalez', 'Lionel Messi', 'Lautaro Martinez', 'Julian Alvarez', 'Giuliano Simeone']
  },
  {
    code: 'AUT', name: 'Áustria', flag: '🇦🇹', line: 5, col: 4,
    players: ['Emblema Áustria', 'Alexander Schlager', 'Patrick Pentz', 'David Alaba', 'Kevin Danso', 'Philipp Lienhart', 'Stefan Posch', 'Phillipp Mwene', 'Alexander Prass', 'Xaver Schlager', 'Marcel Sabitzer', 'Konrad Laimer', 'Foto Oficial Áustria', 'Florian Grillitsch', 'Nicolas Seiwald', 'Romano Schmid', 'Patrick Wimmer', 'Christoph Baumgartner', 'Michael Gregoritsch', 'Marko Arnautović']
  },
  {
    code: 'POR', name: 'Portugal', flag: '🇵🇹', line: 5, col: 5,
    players: ['Emblema Portugal', 'Diogo Costa', 'Jose Sa', 'Ruben Dias', 'João Cancelo', 'Diogo Dalot', 'Nuno Mendes', 'Gonçalo Inácio', 'Bernardo Silva', 'Bruno Fernandes', 'Ruben Neves', 'Vitinha', 'Foto Oficial Portugal', 'João Neves', 'Cristiano Ronaldo', 'Francisco Trincao', 'João Felix', 'Gonçalo Ramos', 'Pedro Neto', 'Rafael Leão']
  },
  {
    code: 'UZB', name: 'Uzbequistão', flag: '🇺🇿', line: 5, col: 6,
    players: ['Emblema Uzbequistão', 'Utkir Yusupov', 'Farrukh Savfiev', 'Sherzod Nasrullaev', 'Umar Eshmurodov', 'Husniddin Aliqulov', 'Rustamjon Ashurmatov', 'Khojiakbar Alijonov', 'Abdukodir Khusanov', 'Odiljon Hamrobekov', 'Otabek Shukurov', 'Jamshid Iskanderov', 'Foto Oficial Uzbequistão', 'Azizbek Turgunboev', 'Khojimat Erkinov', 'Eldor Shomurodov', 'Oston Urunov', 'Jaloliddin Masharipov', 'Igor Sergeev', 'Abbosbek Fayzullaev']
  },
  {
    code: 'ENG', name: 'Inglaterra', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', line: 5, col: 7,
    players: ['Emblema Inglaterra', 'Jordan Pickford', 'John Stones', 'Marc Guéhi', 'Ezri Konsa', 'Trent Alexander-Arnold', 'Reece James', 'Dan Burn', 'Jordan Henderson', 'Declan Rice', 'Jude Bellingham', 'Cole Palmer', 'Foto Oficial Inglaterra', 'Morgan Rogers', 'Anthony Gordon', 'Phil Foden', 'Bukayo Saka', 'Harry Kane', 'Marcus Rashford', 'Ollie Watkins']
  },
  {
    code: 'GHA', name: 'Gana', flag: '🇬🇭', line: 5, col: 8,
    players: ['Emblema Gana', 'Lawrence Ati Zigi', 'Tariq Lamptey', 'Mohammed Salisu', 'Alidu Seidu', 'Alexander Djiku', 'Gideon Mensah', 'Caleb Yirenkyi', 'Abdul Issahaku Fatawu', 'Thomas Partey', 'Salis Abdul Samed', 'Kamaldeen Sulemana', 'Foto Oficial Gana', 'Mohammed Kudus', 'Inaki Williams', 'Jordan Ayew', 'Andrew Ayew', 'Joseph Paintsil', 'Osman Bukari', 'Antoine Semenyo']
  },

  // L6
  {
    code: 'SEN', name: 'Senegal', flag: '🇸🇳', line: 6, col: 1,
    players: ['Emblema Senegal', 'Edouard Mendy', 'Yehvann Diouf', 'Moussa Niakhaté', 'Abdoulaye Seck', 'Ismail Jakobs', 'El Hadji Malick Diouf', 'Kalidou Koulibaly', 'Idrissa Gana Gueye', 'Pape Matar Sarr', 'Pape Gueye', 'Habib Diarra', 'Foto Oficial Senegal', 'Lamine Camara', 'Sadio Mane', 'Ismaïla Sarr', 'Boulaye Dia', 'Iliman Ndiaye', 'Nicolas Jackson', 'Krepin Diatta']
  },
  {
    code: 'NOR', name: 'Noruega', flag: '🇳🇴', line: 6, col: 2,
    players: ['Emblema Noruega', 'Orjan Nyland', 'Julian Ryerson', 'Leo Ostigård', 'Kristoffer Vassbakk Ajer', 'Marcus Holmgren Pedersen', 'David Møller Wolfe', 'Torbjørn Heggem', 'Morten Thorsby', 'Martin Ødegaard', 'Sander Berge', 'Andreas Schjelderup', 'Foto Oficial Noruega', 'Patrick Berg', 'Erling Haaland', 'Alexander Sørloth', 'Aron Dønnum', 'Jorgen Strand Larsen', 'Antonio Nusa', 'Oscar Bobb']
  },
  {
    code: 'ALG', name: 'Argélia', flag: '🇩🇿', line: 6, col: 3,
    players: ['Emblema Argélia', 'Alexis Guendouz', 'Ramy Bensebaini', 'Youcef Atal', 'Rayan Aït-Nouri', 'Mohamed Amine Tougai', 'Aïssa Mandi', 'Ismael Bennacer', 'Houssem Aouar', 'Hicham Boudaoui', 'Ramiz Zerrouki', 'Nabil Bentaleb', 'Foto Oficial Argélia', 'Farés Chaibi', 'Riyad Mahrez', 'Said Benrahma', 'Anis Hadj Moussa', 'Amine Gouiri', 'Baghdad Bounedjah', 'Mohammed Amoura']
  },
  {
    code: 'JOR', name: 'Jordânia', flag: '🇯🇴', line: 6, col: 4,
    players: ['Emblema Jordânia', 'Yazeed Abulaila', 'Ihsan Haddad', 'Mohammad Abu Hashish', 'Yazan Al-Arab', 'Abdallah Nasib', 'Saleem Obaid', 'Mohammad Abualnadi', 'Ibrahim Saadeh', 'Nizar Al-Rashdan', 'Noor Al-Rawabdeh', 'Mohannad Abu Taha', 'Foto Oficial Jordânia', 'Amer Jamous', 'Musa Al-Taamari', 'Yazan Al-Naimat', 'Mahmoud Al-Mardi', 'Ali Olwan', 'Mohammad Abu Zrayq', 'Ibrahim Sabra']
  },
  {
    code: 'COD', name: 'Rep. Dem. Congo', flag: '🇨🇩', line: 6, col: 5,
    players: ['Emblema RD Congo', 'Lionel Mpasi', 'Aaron Wan-Bissaka', 'Axel Tuanzebe', 'Arthur Masuaku', 'Chancel Mbemba', 'Joris Kayembe', 'Charles Pickel', 'Ngal\'ayel Mukau', 'Edo Kayembe', 'Samuel Moutoussamy', 'Noah Sadiki', 'Foto Oficial RD Congo', 'Théo Bongonda', 'Meschak Elia', 'Yoane Wissa', 'Brian Cipenga', 'Fiston Mayele', 'Cédric Bakambu', 'Nathanaël Mbuku']
  },
  {
    code: 'COL', name: 'Colômbia', flag: '🇨🇴', line: 6, col: 6,
    players: ['Emblema Colômbia', 'Camilo Vargas', 'David Ospina', 'Dávinson Sánchez', 'Yerry Mina', 'Daniel Munoz', 'Johan Mojica', 'Jhon Lucumí', 'Santiago Arias', 'Jefferson Lerma', 'Kevin Castaño', 'Richard Rios', 'Foto Oficial Colômbia', 'James Rodriguez', 'Juan Fernando Quintero', 'Jorge Carrascal', 'Jhon Arias', 'Jhon Córdoba', 'Luis Suarez', 'Luis Diaz']
  },
  {
    code: 'CRO', name: 'Croácia', flag: '🇭🇷', line: 6, col: 7,
    players: ['Emblema Croácia', 'Dominik Livaković', 'Duje Caleta-Car', 'Josko Gvardiol', 'Josip Stanišić', 'Luka Vušković', 'Josip Sutalo', 'Kristijan Jakic', 'Luka Modrić', 'Mateo Kovacic', 'Martin Baturina', 'Lovro Majer', 'Foto Oficial Croácia', 'Mario Pasalic', 'Petar Sucic', 'Ivan Perišić', 'Marco Pasalic', 'Ante Budimir', 'Andrej Kramarić', 'Franjo Ivanovic']
  },
  {
    code: 'PAN', name: 'Panamá', flag: '🇵🇦', line: 6, col: 8,
    players: ['Emblema Panamá', 'Orlando Mosquera', 'Luis Mejia', 'Fidel Escobar', 'Andres Andrade', 'Michael Amir Murillo', 'Eric Davis', 'Jose Cordoba', 'Cesar Blackman', 'Cristian Martinez', 'Aníbal Godoy', 'Adalberto Carrasquilla', 'Foto Oficial Panamá', 'Édgar Bárcenas', 'Carlos Harvey', 'Ismael Díaz', 'Jose Fajardo', 'Cecilio Waterman', 'Jose Luiz Rodriguez', 'Alberto Quintero']
  },
];

export function buildTeams2026Groups(): TeamGroup[] {
  return TEAMS_2026_MATRIX.map((team) => {
    const rackCoordinate = `L${team.line}-C${team.col}`;
    const stickers: StickerItem[] = team.players.map((playerName, index) => {
      const num = index + 1;
      const code = `${team.code}${num}`;
      const isFoil = num === 1;
      const isTeamPhoto = num === 13;

      // Precificação canônica de tabela
      let price = 2.5; // comum padrão
      if (isFoil) {
        price = ['BRA', 'ARG', 'FRA', 'GER', 'ESP', 'ENG', 'POR'].includes(team.code) ? 10.0 : 5.0;
      } else if (isTeamPhoto) {
        price = 5.0;
      } else {
        // Craques em destaque Copa 2026
        if (team.code === 'BRA' && [14, 20].includes(num)) price = 10.0; // Vini Jr, Estévão
        else if (team.code === 'ARG' && num === 17) price = 10.0; // Messi
        else if (team.code === 'POR' && num === 15) price = 10.0; // Cristiano Ronaldo
        else if (team.code === 'FRA' && [15, 20].includes(num)) price = 10.0; // Dembélé, Mbappé
        else if (team.code === 'NOR' && num === 15) price = 10.0; // Haaland
        else if (team.code === 'ESP' && num === 15) price = 10.0; // Lamine Yamal
        else if (team.code === 'ENG' && [11, 18].includes(num)) price = 10.0; // Bellingham, Kane
        else if (team.code === 'GER' && num === 11) price = 8.0; // Wirtz
        else if (team.code === 'EGY' && num === 17) price = 8.0; // Salah
      }

      return {
        id: `2026-${code}`,
        code,
        name: playerName,
        teamCode: team.code,
        teamName: team.name,
        edition: '2026',
        number: num,
        type: isFoil ? 'foil' : 'comum',
        isFoil,
        basePrice: price,
        rackCoordinate,
        flag: team.flag,
      };
    });

    return {
      code: team.code,
      name: team.name,
      flag: team.flag,
      rackCoordinate,
      line: team.line,
      column: team.col,
      stickers,
    };
  });
}
