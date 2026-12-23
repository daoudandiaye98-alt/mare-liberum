// Mare Liberum · a question in German, French or Spanish finds what describes itself in English (since 3.254). A leaf: it imports nothing.
// Nearly every tool describes itself in English. On 23 December 2026 sixteen needs were put to the search in German and in English: "Rechnung als PDF
// erstellen" found nothing that "create invoice pdf" found, and none of the first five was the same for fifteen of them. A model that translates costs a
// graphics card or a stranger's service for every question; here stands a table of what people ask tools for, a few microseconds a question.
//   table     one line, one meaning: the English word tools use most ("+" joins two) and others of its kind, then German, French, Spanish
//   endings   Rechnungen, factures, facturas: a word is looked up as it stands, then without its ending
//   compounds Wettervorhersage is Wetter and Vorhersage: a long German word is cut where both halves stand in the table
//   both      the question is asked as it was written and in English, and the better place counts, so a German shop is still found by its German words
// It answers null for a question that shows no word of the three languages, and words that are English too (brief, gift, handy) never show one.
const TABLE = `
create|erstellen anlegen anfertigen erstelle|créer|crear
generate|erzeugen generieren|générer|generar
make|machen mach|faire fais|hacer haz
build|bauen aufbauen|construire|construir
write|schreiben verfassen|écrire rédiger|escribir redactar
read|lesen auslesen vorlesen einlesen|lire|leer
send|schicken senden verschicken versenden zuschicken|envoyer|enviar mandar
receive|empfangen erhalten|recevoir|recibir
search|suchen durchsuchen suche|chercher rechercher recherche|buscar búsqueda
find|finden herausfinden auffinden|trouver|encontrar
compare|vergleichen vergleich|comparer comparaison|comparar comparación
check|prüfen überprüfen kontrollieren nachprüfen überprüfung prüfung|vérifier contrôler vérification|comprobar verificar revisar verificación
query|abfragen abfrage|interroger requête|consultar consulta
get fetch|abrufen holen laden abruf|obtenir récupérer|obtener recuperar
download|herunterladen runterladen|télécharger|descargar
upload|hochladen|téléverser|subir
convert|umwandeln konvertieren umrechnen umwandlung|convertir conversion|convertir conversión
translate|übersetzen übersetzung übersetzer|traduire traduction traducteur|traducir traducción traductor
summarize summary|zusammenfassen zusammenfassung|résumer résumé|resumir resumen
analyze analysis|analysieren analyse auswerten auswertung|analyser|analizar análisis
extract|extrahieren herausziehen herauslesen extraktion|extraire extraction|extraer extracción
edit|bearbeiten bearbeitung|modifier éditer|editar modificar
delete|löschen entfernen|supprimer effacer|eliminar borrar
update|aktualisieren aktualisierung|mettre actualiser|actualizar
save store|speichern abspeichern|enregistrer sauvegarder stocker|guardar
share|teilen freigeben|partager|compartir
sort|sortieren|trier|ordenar
filter|filtern|filtrer|filtrar
count|zählen anzahl|compter nombre|contar
calculate calculator|berechnen ausrechnen berechnung rechner|calculer calcul calculatrice|calcular cálculo calculadora
plan planning|planen planung|planifier planification|planificar planificación
schedule|einplanen zeitplan terminieren|programmer|programar
book booking|buchen buchung|réserver réservation|reservar reserva
buy|kaufen einkaufen kauf erwerben|acheter achat|comprar compra
sell|verkaufen verkauf|vendre vente|vender venta
order|bestellen bestellung auftrag|commander commande|pedir pedido
pay payment|bezahlen zahlen zahlung bezahlung überweisen|payer paiement|pagar pago
transfer|überweisung übertragen|virement|transferencia
rent rental|mieten miete vermieten vermietung|louer location|alquilar alquiler
monitor|überwachen überwachung beobachten|surveiller surveillance|vigilar supervisar monitorear
track tracking|verfolgen sendungsverfolgung nachverfolgen|suivre suivi|rastrear seguimiento
detect|erkennen erkennung|détecter détection|detectar detección
remove|wegmachen freistellen|enlever retirer|quitar
validate|validieren validierung|valider validation|validar validación
publish post|veröffentlichen posten|publier publication|publicar publicación
learn|lernen|apprendre|aprender
test|testen|tester|probar prueba
automate automation|automatisieren automatisierung|automatiser automatisation|automatizar automatización
connect|verbinden anbinden|connecter relier|conectar
open|öffnen|ouvrir|abrir
add|hinzufügen eintragen einfügen ergänzen|ajouter|añadir agregar
show|anzeigen zeigen zeige|afficher montrer|mostrar
use|benutzen nutzen verwenden|utiliser|usar utilizar
list|auflisten liste listen|lister|listar lista
run execute|ausführen ausführung|exécuter exécution|ejecutar ejecución
record|aufnehmen aufzeichnen aufnahme aufzeichnung|enregistrement|grabar grabación
transcribe transcription|transkribieren abtippen transkription verschriftlichen|transcrire|transcribir transcripción
scan|einscannen scannen|scanner numériser|escanear
sign signature|unterschreiben unterschrift signieren|signer|firmar firma
encrypt encryption|verschlüsseln verschlüsselung|chiffrer chiffrement|cifrar cifrado
compress|komprimieren verkleinern|compresser|comprimir
merge|zusammenführen zusammenfügen|fusionner|fusionar unir
split|aufteilen zerlegen|diviser découper|dividir separar
classify|einordnen klassifizieren kategorisieren|classer classifier|clasificar
recommend|empfehlen empfehlung|recommander recommandation|recomendar recomendación
answer|beantworten antworten antwort|répondre réponse|responder respuesta
ask question|fragen frage|poser|preguntar pregunta
apply application|bewerben bewerbung|postuler candidature|solicitar solicitud
register registration|registrieren anmeldung registrierung|inscrire inscription|registrar registro
cancel|kündigen kündigung stornieren stornierung|annuler résilier annulation|cancelar cancelación
manage management|verwalten verwaltung|gérer gestion|gestionar administrar gestión
clean|bereinigen säubern reinigen|nettoyer|limpiar
fix|beheben|corriger|corregir
repair|reparieren reparatur|réparer réparation|reparar arreglar
optimize|optimieren optimierung|optimiser optimisation|optimizar optimización
measure|messen messung|mesurer|medir
estimate|schätzen schätzung|estimer|estimar
forecast predict|vorhersagen vorhersage prognose|prédire prévision prévisions|predecir pronóstico previsión
invest investment|anlegen investieren geldanlage|investir investissement|invertir inversión
donate donation|spenden spende|donner|donar donación
drive|fahren|conduire|conducir
flight fly|fliegen flug flüge|voler vol vols|volar vuelo vuelos
travel trip|reisen reise verreisen|voyager voyage|viajar viaje
cook|kochen|cuisiner cuisine|cocinar cocina
recipe|rezept rezepte|recette recettes|receta recetas
draw|zeichnen zeichnung malen|dessiner dessin|dibujar dibujo
sing song|singen lied lieder|chanter chanson|cantar canción canciones
play|spielen abspielen|jouer|jugar reproducir
crawl scrape|auslesen abgrasen|aspirer|raspar
invoice|rechnung faktura e-rechnung|facture|factura
receipt|quittung beleg kassenbon|reçu|recibo
quote|angebot kostenvoranschlag|devis|presupuesto cotización
contract|vertrag|contrat|contrato
tax|steuer steuern steuererklärung|impôt impôts fiscalité|impuesto impuestos
vat|mehrwertsteuer umsatzsteuer ust mwst|tva|iva
accounting bookkeeping|buchhaltung buchführung|comptabilité|contabilidad
salary payroll|gehalt lohn gehälter lohnabrechnung|salaire paie|salario sueldo nómina
money|geld|argent|dinero
price|preis preise|prix|precio precios
cheap|günstig günstige günstigste günstigen billig billige preiswert|cher|barato barata baratos
expensive|teuer teure|coûteux|caro
cost|kosten|coût coûts|costo coste costos
discount coupon|rabatt gutschein rabatte|remise réduction|descuento cupón
stock share|aktie aktien|actions|acciones
stock+price|aktienkurs aktienkurse börsenkurs börsenkurse||cotizaciones
stock+exchange|börse|bourse|bolsa
exchange+rate|wechselkurs wechselkurse|change|cambio
currency|währung währungen|devise monnaie|moneda divisa
bank+account|konto bankkonto konten|compte|cuenta
credit loan|kredit darlehen|crédit prêt|crédito préstamo
insurance|versicherung versicherungen|assurance|seguro seguros
interest+rate|zins zinsen zinssatz|taux|tasa interés
budget|haushaltsplan|budget|presupuestar
customer|kunde kunden kundin|client clients|cliente clientes
customer+support|kundendienst kundenservice kundensupport|service-client|soporte
company business|firma firmen unternehmen betrieb|entreprise société|empresa empresas
company+registry|handelsregister firmenbuch unternehmensregister|registre|registro-mercantil
employee staff|mitarbeiter angestellte personal|employé employés|empleado empleados
job jobs|stelle stellen stellenangebote arbeitsplatz|emploi emplois|empleo trabajo
resume cv|lebenslauf|curriculum|currículum
lead leads|interessenten neukunden|prospects|prospectos
advertising ads|werbung werbeanzeige werbeanzeigen|publicité annonces|publicidad anuncios
product|produkt produkte ware artikel|produit produits|producto productos
shop store|laden geschäft onlineshop|boutique magasin|tienda
inventory stock|lager lagerbestand bestand|inventaire|inventario existencias
shipping delivery|versand lieferung liefern|livraison expédition|envío entrega
parcel package|paket pakete sendung|colis|paquete
return refund|rücksendung rückerstattung erstattung retoure|remboursement retour|reembolso devolución
review reviews|bewertung bewertungen rezension rezensionen|avis|reseña reseñas opiniones
email|e-mail mail mails e-mails|courriel mél|correo
message|nachricht mitteilung|message|mensaje mensajes
news|nachrichten neuigkeiten schlagzeilen|actualités nouvelles|noticias
phone+call|anruf anrufen telefonat anrufe|appel appeler|llamada llamar
phone+number|telefonnummer rufnummer handynummer|téléphone|teléfono
address|adresse anschrift adressen|adresse|dirección direcciones
contact contacts|kontakt kontakte|contact|contacto contactos
calendar|kalender|calendrier agenda|calendario
event appointment|termin termine veranstaltung veranstaltungen|rendez-vous événement|cita evento eventos
meeting|besprechung sitzung treffen|réunion|reunión
reminder|erinnerung erinnern|rappel|recordatorio
task|aufgabe aufgaben|tâche tâches|tarea tareas
project|projekt projekte|projet|proyecto
note notes|notiz notizen|note|nota notas
document|dokument dokumente unterlagen|document documents|documento documentos
file|datei dateien|fichier fichiers|archivo archivos fichero
folder|ordner verzeichnis|dossier|carpeta
table spreadsheet|tabelle tabellen|tableau tableaux|tabla tablas
form|formular formulare|formulaire|formulario
image|bild bilder grafik grafiken|image images|imagen imágenes
photo|foto fotos|photo|foto
background|hintergrund|arrière-plan fond|fondo
logo|firmenlogo|logo|logotipo
video|videos film filme|vidéo vidéos|vídeo vídeos película
audio|ton tonaufnahme|audio|sonido
voice|stimme|voix|voz
speech|sprache sprachausgabe|parole|
music|musik|musique|música
subtitles|untertitel|sous-titres|subtítulos
text|texte|texte textes|texto textos
word|wort wörter|mot mots|palabra palabras
language|sprachen|langue langues|idioma idiomas lengua
english|englisch englische englischen|anglais|inglés
german|deutsch deutsche deutschen|allemand|alemán
french|französisch|français|francés
spanish|spanisch|espagnol|español
website web page|webseite webseiten seite internetseite|site page|sitio página páginas
domain|domäne domainname|domaine|dominio
link|verweis verlinkung|lien liens|enlace enlaces
browser|webbrowser|navigateur|navegador
screenshot|bildschirmfoto bildschirmaufnahme|capture|captura
search+engine|suchmaschine|moteur|buscador
data|daten|données|datos
database|datenbank datenbanken||
statistics|statistik statistiken kennzahlen|statistiques|estadística estadísticas
chart|diagramm diagramme schaubild|graphique|gráfico gráficos
report|bericht berichte|rapport|informe
code|quellcode quelltext|code|código
error bug|fehler|erreur bogue|fallo
security|sicherheit|sécurité|seguridad
vulnerability|sicherheitslücke schwachstelle schwachstellen|vulnérabilité faille|vulnerabilidad
password|passwort kennwort|mot-de-passe|contraseña
server|servern|serveur|servidor
cloud|wolke|nuage|nube
key|schlüssel|clé|clave llave
interface api|schnittstelle|interface|interfaz
software|programm anwendung|logiciel|programa
free|kostenlos kostenlose gratis umsonst|gratuit gratuite|gratuito gratuita
local|lokal örtlich|local|local
weather|wetter|météo|clima meteorológico
temperature|temperatur|température|temperatura
rain|regen|pluie|lluvia
map|karte landkarte karten|carte|mapa mapas
route directions|route routen wegbeschreibung strecke|itinéraire|ruta rutas
location place|ort orte standort|lieu emplacement|lugar ubicación
city|stadt städte|ville villes|ciudad ciudades
country|land länder|pays|país países
germany|deutschland|allemagne|alemania
austria|österreich|autriche|
switzerland|schweiz|suisse|suiza
france|frankreich|france|francia
spain|spanien|espagne|españa
italy|italien|italie|italia
europe|europa||
cologne|köln||
munich|münchen||
vienna|wien|vienne|viena
hotel accommodation|unterkunft unterkünfte|hébergement|alojamiento
airport|flughafen|aéroport|aeropuerto
train|zug züge bahn bahnhof|train gare|tren trenes
car|auto autos fahrzeug wagen|voiture véhicule|coche vehículo
bike bicycle|fahrrad fahrräder rad|vélo|bicicleta
apartment|wohnung wohnungen|appartement|apartamento piso
real+estate|immobilie immobilien|immobilier|inmobiliaria inmuebles
house|haus häuser|maison|casa
restaurant|gaststätte restaurants|restaurant restaurants|restaurante restaurantes
hotel|hotel hotels|hôtel hôtels|hotel hoteles
food|essen lebensmittel nahrung|nourriture alimentation|comida alimentos
health|gesundheit|santé|salud
doctor|arzt ärzte ärztin|médecin|médico médicos
drug medicine medication|medikament medikamente arznei arzneimittel|médicament médicaments|medicamento medicamentos
disease|krankheit krankheiten|maladie maladies|enfermedad enfermedades
study research|studie studien forschung|étude études|estudio estudios investigación
science|wissenschaft|science|ciencia
scientific|wissenschaftlich wissenschaftliche|scientifique scientifiques|científico científicos
paper papers|aufsatz fachartikel veröffentlichung|article articles|artículo artículos
book|buch bücher|livre livres|libro libros
library|bibliothek|bibliothèque|biblioteca
law legal|gesetz gesetze recht rechtlich|loi droit juridique|ley leyes legal
court|gericht|tribunal|tribunal
decision judgment|urteil urteile entscheidung|jugement décision|sentencia decisión
judicial|gerichtlich|judiciaire|judicial judiciales
patent|patente patentschrift|brevet|patente
trademark brand|marke marken markenname|marque|marca
school|schule schulen unterricht|école|escuela
child children|kind kinder|enfant enfants|niño niños
women woman|frau frauen damen|femme femmes|mujer mujeres
men man|mann männer herren|homme hommes|hombre hombres
shoes|schuh schuhe|chaussure chaussures|zapato zapatos
clothing|kleidung bekleidung|vêtement vêtements|ropa
jewelry|schmuck|bijoux|joyería
furniture|möbel|meubles|muebles
coffee|kaffee|café|café
tea|tee||
wine|wein weine|vin vins|vino vinos
gift present|geschenk geschenke|cadeau cadeaux|regalo regalos
flowers|blume blumen|fleur fleurs|flor flores
toys|spielzeug|jouet jouets|juguete juguetes
game|spiel spiele|jeu jeux|juego juegos
sport sports|sportergebnisse sportarten|sportif|deporte deportes
football soccer|fußball|football|fútbol
result score|ergebnis ergebnisse spielstand|résultat résultats|resultado resultados
holiday|feiertag feiertage urlaub ferien|vacances férié|vacaciones festivo
time|uhrzeit zeit|heure|hora
time+zone|zeitzone zeitzonen||
date|datum|date|fecha
year|jahr jahre|année|año
day|tag tage täglich|jour jours|día días
history|geschichte verlauf|histoire historique|historia historial
current live|aktuell aktuelle aktuellen echtzeit|actuel actuelle|actual actuales
automatic|automatisch automatische|automatique|automático
ai|ki|ia|ia
change|änderung änderungen ändern|changement changements changer|cambiar cambios
status|status zustand|statut|estado
nearby|nähe umgebung|proximité|cerca cercanos
availability|verfügbarkeit verfügbar|disponibilité disponible|disponibilidad
latest|neueste neuesten letzte letzten|dernières derniers dernière dernier|últimas últimos última último
person|person personen|personne personnes|persona personas
sanctions|sanktion sanktionen sanktionsliste sanktionslisten|sanctions|sanción sanciones
departure|abfahrt abfahrten|départ départs|salida salidas
arrival|ankunft|arrivée|llegada
bus|busse||autobús autobuses
medical|medizinisch medizinische|médical médicales médicale|
tender|ausschreibung ausschreibungen||licitación licitaciones
public|öffentlich öffentliche|public publics publique|público pública públicas públicos
horoscope|horoskop||horóscopo
today|heute||hoy
tomorrow|morgen|demain|mañana
electronic|elektronisch elektronische|électronique électroniquement|electrónico electrónica electrónicamente
post|beitrag beiträge||
import|importieren|importer|importar
export|exportieren|exporter|exportar
copy|kopieren kopie|copier copie|copiar copia
install|installieren|installer|instalar
configure|konfigurieren einrichten einstellen|configurer|configurar
start|starten|démarrer|iniciar
stop|anhalten stoppen|arrêter|detener
backup|sicherung datensicherung|sauvegarde|respaldo
user|benutzer nutzer anwender|utilisateur utilisateurs|usuario usuarios
access|zugriff zugang|accès|acceso
permission|berechtigung berechtigungen|autorisation|permiso permisos
privacy|datenschutz privatsphäre|confidentialité|privacidad
robot|roboter||
sensor|sensoren|capteur capteurs|sensor sensores
crop|zuschneiden|recadrer|recortar
resize|skalieren|redimensionner|redimensionar
watermark|wasserzeichen|filigrane|
icon|symbole|icône icônes|icono iconos
font|schriftart schriftarten||tipografía
story|erzählung|récit|cuento
poem|gedicht gedichte|poème|poema
joke|witz witze|blague blagues|chiste chistes
grammar|grammatik rechtschreibung|grammaire orthographe|gramática ortografía
dictionary|wörterbuch|dictionnaire|diccionario
math|mathematik mathe|mathématiques|matemáticas
physics|physik|physique|física
chemistry|chemie|chimie|química
biology|biologie||biología
space|weltraum raumfahrt|espace|espacio
politics|politik|politique|política
parliament|parlament bundestag|parlement|parlamento
economy|wirtschaft|économie|economía
supplier|lieferant lieferanten|fournisseur fournisseurs|proveedor proveedores
manufacturer|hersteller|fabricant fabricants|fabricante fabricantes
warehouse|lagerhaus|entrepôt|almacén
customs|zoll|douane|aduana
fuel|benzin sprit kraftstoff spritpreise|carburant|gasolina combustible
gas+station|tankstelle tankstellen||gasolinera gasolineras
charging+station|ladestation ladestationen ladesäule ladesäulen||
parking|parkplatz parkplätze parken||aparcamiento estacionamiento
traffic|verkehr stau|circulation|tráfico
beach|strände|plage plages|playa playas
hiking|wandern wanderung wanderwege|randonnée randonnées|senderismo
ticket|eintrittskarte eintrittskarten fahrkarte fahrkarten|billet billets|entradas billete billetes
concert|konzert konzerte|concerts|concierto conciertos
museum|museen|musée musées|museo museos
cinema|kino|cinéma|cine
snow|schnee|neige|nieve
storm|sturm unwetter|tempête|tormenta
sleep|schlafen schlaf|dormir sommeil|sueño
nutrition|ernährung||nutrición
calories|kalorien||calorías
hospital|krankenhaus klinik|hôpital|hospital hospitales
pharmacy|apotheke apotheken|pharmacie pharmacies|farmacia farmacias
symptoms|symptome|symptômes|síntomas
therapy|therapie|thérapie|terapia
dentist|zahnarzt|dentiste|dentista
lawyer|anwalt rechtsanwalt|avocat avocats|abogado abogados
wedding|hochzeit|mariage|boda
birthday|geburtstag|anniversaire|cumpleaños
party|feier|fête|fiesta
friend|freund freunde|amis|amigo amigos
family|familie|famille|familia
university|universität hochschule|université|universidad
course|kurs kurse lehrgang||curso cursos
exam|klausur|examen|exámenes
teacher|lehrer|enseignant professeur|profesor
student|schüler studenten|élève élèves étudiant étudiants|estudiante estudiantes
model|modell modelle|modèle modèles|modelo modelos
agent|agenten vertreter|agents|agente agentes
memory|gedächtnis speicher|mémoire|memoria
knowledge|wissen|connaissance savoir|conocimiento
idea ideas|idee ideen|idée idées|idea
name|namen vorname nachname|nom prénom|nombre nombres
color|farbe farben|couleur couleurs|colores
size|größe größen|taille|tamaño talla
unit|einheit einheiten|unité unités|unidad unidades
information|informationen infos|informations|información
connection|verbindung verbindungen|connexion|conexión
timetable|fahrplan fahrpläne|horaires|horarios
screen|bildschirm|écran|pantalla
weight|gewicht|poids|peso
distance|entfernung abstand|distance|distancia
electricity|strom|électricité|electricidad
energy|energie|énergie|energía
solar|solaranlage photovoltaik|solaire|solar
water|wasser|eau|agua
air+quality|luftqualität||
air|luft|air|aire
quality|qualität|qualité|calidad
earthquake|erdbeben|séisme|terremoto
satellite|satelliten satellit|satellite|satélite
government|regierung behörde behörden|gouvernement|gobierno
election|wahl wahlen|élection élections|elección elecciones
population|bevölkerung einwohner|population|población habitantes
balance|guthaben kontostand|solde|saldo
wallet|geldbörse brieftasche|portefeuille|cartera billetera
crypto|kryptowährung kryptowährungen krypto|cryptomonnaie|criptomoneda criptomonedas
trading|handeln handel|négoce|comercio
marketplace market|marktplatz markt|marché|mercado
network|netzwerk netzwerke|réseau réseaux|redes
comment|kommentar kommentare|commentaire|comentario comentarios
follower followers|abonnenten|abonnés|seguidores
subscription|abo abonnement|abonnement|suscripción
license|lizenz lizenzen|licence|licencia
identity|identität ausweis|identité|identidad
fraud scam|betrug betrüger|fraude arnaque|fraude estafa
number|nummer zahl|numéro numéros|número números
barcode qr|strichcode|code-barres|código-barras
printer print|drucken drucker|imprimer imprimante|imprimir impresora
presentation slides|präsentation folien|présentation diapositives|presentación diapositivas
letter|brief anschreiben|lettre|carta
design|gestalten gestaltung entwurf|conception|diseño diseñar
template|vorlage vorlagen|modèles|plantilla plantillas
construction|bauwesen baustelle|chantier|construcción
machine|maschine maschinen gerät geräte|appareil|máquina máquinas
animal pet|tier tiere haustier|animaux|animales mascota
dog|hund hunde|chien chiens|perro perros
cat|katze katzen|chat chats|gato gatos
plant|pflanze pflanzen|plante plantes|planta plantas
garden|garten|jardin|jardín
`;
// words of the three languages that are English words, names of makers or short forms too: they are put into English where another word shows the language,
// and never show it themselves
const BOTH = new Set('imagen cambio meteo mach dia cita tableau vin ton rat brief gift handy war was will die an in am es on fast kind stand wand rock see fund taste spring note notes form record test plan scanner filter budget text video audio logo code server cloud browser link agent agents model image images photo page site message contact document train restaurant football distance population satellite science solar local actual date design route routes email mail mails sport sports software name hotel domain interface change actions chat chats legal article articles location service base compact idea ia ki mode loop marche pain fin tag tage land art bank bar auto autos rad rent real casa marca marque patent patente curriculum tribunal extraction conversion validation surveillance publication inscription transcription recommendation classifier tester signer programmer prospects total fond vol voler colores capture devise dossier rapport ordinal programa solo comercio cancelar manual client clients trier pays plus pro index animales marken film filme analyse absent personal artikel karte carte messe messen fix orte ort lager lokal wagen essen recht hell mai poser subir unir firma firmar resume union mandar café cher comer construction montage reserve fraude savoir retour tour videos carta contar execution detection verification tier air credit temperature election elections reduction expedition verifier presentation licence commander lien listen manner agenda registrar telephone assurance conception voyage emplacement reservation boutique lieu lander optimisation voyager etude ville cafe ware reunion modifier parole tee france public status documents person decision medical sanctions pharmacies hospital hotels cinema personas judicial sensor concerts persona combustible circulation exporter depart installer cine'.split(' '));
// English words that only look like one of the table without its ending (commands, plant, firmware): never put into anything. Both lists were read out of
// English texts: the paragraphs of SQuAD 1.1 dev and the sentences of the open lists, 23 December 2026
const NEVER = new Set('trains locations course courses units decisions credits vins reductions unite united trainer devin munch faiss santer poster mailer executer dominion italian sendmail server models control pages notes posts commands command changes messages compare plans codes sites lists domains dates costs tests edits names classes color spend execute court serve routes plants finds plant studies photos controls sends connects serves interfaces ideas animals patents briefs tiers wages detects programme filter compares firms captures router temperatures colors verifies employer lands texts signs animal plane valid films firmware extra respond finder reserves restaurants kinds fraud resumes executes logos sciences analyst satellites employ distances locale inter reserve spends programmes sender marks relies historian opinions licences classifies analyses locales holes retire compresses responds locals energies males agendas marker assurances footballer marquee inform employs footballs fairs envoys trait memoir cafes carts extras singer utilises vents actioner landmarks aspire audios envoy access model install stock students contacts exports robots stocks symbol budgets starter populations families symbols imports starts configure icons persons presentations employees installs conversions employee publications copies statute symptoms statuses parks executions sprite statue hospitals reservations statutes economies detections statues inscriptions sensors dossiers exams eleven expeditions sprites scanners conceptions importers symptom cinemas testers listener signers poems programmers manners vines parkland commanders'.split(' '));
// small English words: they speak against the three languages
const ENGLISH = new Set('how many much did does do was were been being has have had over into your yours their its his her our when where while than then them these those there about after before using use used via out up through between without within both each every all any other others so if but not no one two behind across whose why should would could will let lets make makes your you they we he she'.split(' '));
const fold = (w) => String(w || '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '');
const flat = (w) => w.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
const ENDS = ['ungen', 'ens', 'ern', 'en', 'er', 'es', 'em', 'e', 'n', 's', 't'];
const bare = (w) => { for (const e of ENDS) if (w.length - e.length >= 4 && w.endsWith(e)) return e === 'ungen' ? w.slice(0, -2) : w.slice(0, -e.length); return w; };
const WHOLE = new Map(), BARE = new Map(), GERMAN = new Set(), SAID = new Set();
for (const line of TABLE.trim().split('\n')) {
  const [en, ...lands] = line.split('|'), to = en.split(' '); to.forEach((w) => w.split('+').forEach((x) => SAID.add(x)));
  lands.forEach((l, k) => { for (const w of l.split(' ')) { const f = fold(w), first = to[0].split('+'); if (f.includes('-') || !f) continue; if (!WHOLE.has(f)) WHOLE.set(f, first); const b = bare(f); if (!BARE.has(b)) BARE.set(b, first); if (k === 0 && f.length >= 3) GERMAN.add(f); } });
}
// small words of the three languages the search does not drop by itself: they show the language and leave the English question
const SMALL = new Set('eines einer einem mein meine meinen meiner meinem unser unsere unseren dein deine ihr ihre wie wo wann warum welche welcher welches welchen gibt vom zum zur nach uber ohne gegen durch nicht kein keine alle jede jeder jedes man ins ans als aus bei bis auch nur oder sowie damit wenn dass mir mich wir uns sie er sein haben hat wurde werden wird kann konnen mochte soll sollen muss bitte etwas alles neue neuen neuer neues le la les un une des du et ou pour avec sur dans par en au aux mon ma mes je il nous vous est sont que qui quoi comment quand sans ce cette ces votre pas partir per andere anderen anderer autre autres otro otra otros otras el los las una unos unas para con por de del al mi mis tu tus es son como donde cuando sin este esta estos nuestro quiero necesito veux voudrais cherche besoin'.split(' '));
// two words that mean something else together, the small words between them left out ("base de données")
const PAIRS = new Map(Object.entries({ 'base donnees': 'database', 'cours actions': 'stock price', 'cours bourse': 'stock price', 'base datos': 'database', 'mot passe': 'password', 'taux change': 'exchange rate', 'tipo cambio': 'exchange rate', 'bien immobilier': 'real estate', 'biens immobiliers': 'real estate', 'bienes raices': 'real estate', 'intelligence artificielle': 'ai', 'inteligencia artificial': 'ai', 'kunstliche intelligenz': 'ai', 'kunstlicher intelligenz': 'ai', 'capture ecran': 'screenshot', 'captures ecran': 'screenshot', 'captura pantalla': 'screenshot', 'capturas pantalla': 'screenshot', 'reseaux sociaux': 'social media', 'redes sociales': 'social media', 'soziale medien': 'social media', 'sozialen medien': 'social media', 'moins cher': 'cheap', 'site web': 'website', 'sites web': 'website', 'sitio web': 'website', 'sitios web': 'website', 'pagina web': 'website', 'paginas web': 'website', 'page web': 'website', 'pages web': 'website', 'compte bancaire': 'bank account', 'cuenta bancaria': 'bank account', 'service client': 'customer support', 'moteur recherche': 'search engine', 'motor busqueda': 'search engine', 'registre commerce': 'company registry', 'registro mercantil': 'company registry', 'code barres': 'barcode', 'codigo barras': 'barcode', 'numero telephone': 'phone number', 'numero telefono': 'phone number', 'piece jointe': 'attachment', 'feuille calcul': 'spreadsheet', 'hoja calculo': 'spreadsheet', 'zona horaria': 'time zone', 'fuseau horaire': 'time zone', 'fuseaux horaires': 'time zone', 'appel offres': 'tender', 'appels offres': 'tender', 'arriere plan': 'background', 'aujourd hui': 'today', 'station service': 'gas station', 'borne recharge': 'charging station', 'bornes recharge': 'charging station', 'correo postal': 'mail letter' }));
const SHOWS = new Set('eines einer einem meine meinen meiner meinem unsere unseren welche welcher welches welchen vom zum zur ohne gegen durch nicht kein keine wenn dass mich haben wurde werden wird konnen mochte sollen bitte etwas pour avec dans nous vous sont quoi quand votre una unos unas para cuando donde nuestro quiero necesito veux voudrais cherche besoin'.split(' '));
const whole = (f) => WHOLE.get(f) || WHOLE.get(flat(f)) || null;
// one word in English: as it stands, without its ending, or as a compound of two German words of the table; null for none
export function wordIn(word) {
  const f = fold(word); if (f.length < 2 || NEVER.has(f) || /\d/.test(f)) return null;
  const at = whole(f) || (f.length > 4 ? ENDS.reduce((x, e) => x || (e !== 't' && f.endsWith(e) && f.length - e.length >= 3 ? whole(f.slice(0, -e.length)) : null), null) || BARE.get(bare(f)) || BARE.get(bare(flat(f))) || null : null); if (at) return at;
  if (f.length < 8) return null;
  for (let i = f.length - 3; i >= 3; i--) {
    const b = whole(f.slice(i)) || (f.length - i > 4 ? BARE.get(bare(f.slice(i))) : null); if (!b || !(GERMAN.has(f.slice(i)) || GERMAN.has(`${bare(f.slice(i))}en`) || GERMAN.has(bare(f.slice(i))) || GERMAN.has(`${bare(f.slice(i))}e`))) continue;
    const left = f.slice(0, i), a = [left, left.replace(/s$/, ''), left.replace(/en$/, ''), left.replace(/n$/, ''), left.replace(/er$/, ''), `${left}e`, `${left}en`].find((x) => x.length >= 3 && GERMAN.has(x));
    if (a) return Object.assign([...new Set([...WHOLE.get(a), ...b])], { english: [[left, a], [f.slice(i)]].every((l) => l.some((x) => BOTH.has(x) || SAID.has(x))) });
  }
  return null;
}
// the words of a question in English, or null where the question shows none of the three languages. Words the table does not hold stay as they are
// (names, places, short forms)
export function inEnglish(toks) {
  const seen = toks.map((t) => ({ t, f: fold(t), en: null })); let shows = 0, plain = 0;
  for (const x of seen) {
    x.small = SMALL.has(x.f); if (SHOWS.has(x.f)) shows++; if (x.small) { if (ENGLISH.has(x.f)) plain++; continue; }
    x.en = wordIn(x.t); if (x.en && !x.en.english && !BOTH.has(x.f) && !SAID.has(x.f)) shows++; else if (ENGLISH.has(x.f) || NEVER.has(x.f) || (!x.en && SAID.has(x.f))) plain++;
  }
  seen.filter((x) => !x.small).forEach((x, i, l) => { if (i && /[aeiou]/.test(x.f) && PAIRS.has(`${l[i - 1].f} ${x.f}`) && !/^(?:page|site|open|service)s? /.test(`${l[i - 1].f} `)) shows++; });
  if (shows < Math.max(1, plain, Math.ceil(toks.length / 6)) || !seen.some((x) => x.en)) return null;
  const out = new Set(), l = seen.filter((x) => !x.small);
  for (let i = 0; i < l.length; i++) { const two = i + 1 < l.length ? PAIRS.get(`${l[i].f} ${l[i + 1].f}`) : null; for (const w of two ? two.split(' ') : l[i].en || [l[i].f]) if (w.length > 1) out.add(w); if (two) i++; }
  return out.size ? [...out] : null;
}
export const TONGUE = Object.freeze({ meanings: TABLE.trim().split('\n').length, words: WHOLE.size });
