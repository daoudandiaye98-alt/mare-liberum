<?php
/**
 * Plugin Name:       Alt Text by Mare Liberum
 * Plugin URI:        https://mareliberum.dev/alt
 * Description:       Writes the missing alt texts of your media library, and of every new picture. One model writes, a second one checks. You pay 0.01 USD for a text that was written, and you see the number before you say yes.
 * Version:           1.0.0
 * Requires at least: 6.0
 * Requires PHP:      7.2
 * Author:            Mare Liberum
 * Author URI:        https://mareliberum.dev
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       mare-liberum-alt-text
 *
 * Nothing leaves this website before an administrator presses the button on Media > Alt texts.
 * After that the plugin sends the public addresses of the pictures that have no alt text, with the words
 * that stand near them, takes the texts that come back and lays them into the media library. It never
 * writes over a text somebody else wrote, and what it wrote it can take away again.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'MLAT_SEA' ) ) {
	define( 'MLAT_SEA', 'https://mareliberum.dev' );
}
define( 'MLAT_WORK', 'mlat_work' );   // The work: its id, the token of its owner, new pictures by themselves or not.
define( 'MLAT_STATE', 'mlat_state' ); // What the service said about it the last time, and how far its news were read.
define( 'MLAT_KEYS', 'mlat_keys' );   // The keys to the credit that was paid here, each with its sum and day: the credit belongs to the owner, also after the work.
define( 'MLAT_MARK', '_mlat' );       // On a picture: sent, text, empty, unsure or closed.
define( 'MLAT_WROTE', '_mlat_wrote' ); // On a picture: a fingerprint of the text this plugin laid down.
define( 'MLAT_PIECE', 200 );
define( 'MLAT_TONGUES', 'de en fr es it nl pl pt cs da sv fi nb hu ro bg el hr sk sl et lv lt ga mt tr uk ja ko zh ar' );

/** The work of this website, or null when there is none. */
function mlat_work() {
	$w = get_option( MLAT_WORK );
	return is_array( $w ) && ! empty( $w['job'] ) && ! empty( $w['token'] ) && preg_match( '/^alt_[a-z2-9]{14}$/', $w['job'] ) ? $w : null;
}

/** German where the administrator reads German, else English. */
function mlat_t( $key ) {
	$de = 0 === strpos( function_exists( 'get_user_locale' ) && is_admin() ? get_user_locale() : get_locale(), 'de' );
	$w  = array(
		'title'   => array( 'Alt texts', 'Bildtexte' ),
		'lead'    => array( 'Whoever hears your website instead of seeing it learns of a picture only its alt text. Search engines and AI assistants read it too.', 'Wer Ihre Website hört statt sieht, erfährt von einem Bild nur seinen Alternativtext. Auch Suchmaschinen und KI-Assistenten lesen ihn.' ),
		/* translators: %s: a number of pictures. */
		'silent'  => array( '%s pictures in your media library have no alt text.', '%s Bilder in Ihrer Mediathek haben keinen Alternativtext.' ),
		'none'    => array( 'Every picture in your media library has an alt text, or was looked at. Well done.', 'Jedes Bild in Ihrer Mediathek hat einen Alternativtext oder wurde angesehen. Gut gemacht.' ),
		'price'   => array( '0.01 USD for a text that was written. Three are free. No subscription. A picture that is only decoration, and one the two models do not agree on, cost nothing.', '0,01 $ je geschriebenem Text. Drei sind frei. Kein Abo. Reine Zierbilder und Bilder, bei denen sich die beiden Modelle nicht einig sind, kosten nichts.' ),
		'make'    => array( 'Write three texts for nothing', 'Drei Texte gratis schreiben lassen' ),
		'sends'   => array( 'With this button the public addresses of the pictures without a text, their titles and the title and address of the page or product they belong to go to mareliberum.dev (Oroboros, Cologne, Germany). Two language models at Hetzner in the EU look at the pictures; the pictures are not kept.', 'Mit diesem Knopf gehen die öffentlichen Adressen der Bilder ohne Text, ihre Titel sowie Titel und Adresse der Seite oder des Produkts, zu dem sie gehören, an mareliberum.dev (Oroboros, Köln). Zwei Sprachmodelle bei Hetzner in der EU sehen sich die Bilder an; gespeichert werden die Bilder nicht.' ),
		'terms'   => array( 'Terms', 'AGB' ),
		'privacy' => array( 'Privacy', 'Datenschutz' ),
		'first'   => array( 'Written for you, and in your media library already:', 'Für Sie geschrieben, und schon in Ihrer Mediathek:' ),
		/* translators: 1: a number of pictures, 2: a sum of money. */
		'open'    => array( '%1$s pictures are still without a text. All of them cost at most %2$s USD.', '%1$s Bilder sind noch ohne Text. Alle zusammen kosten höchstens %2$s $.' ),
		'load'    => array( 'Load credit by card, once, no subscription. It counts for a year. Nothing is written before you say yes.', 'Guthaben mit Karte laden, einmal, kein Abo. Es gilt ein Jahr. Geschrieben wird erst nach Ihrem Ja.' ),
		/* translators: 1: a sum of money, 2: a number of texts. */
		'pack'    => array( '%1$s USD for %2$s texts', '%1$s $ für %2$s Texte' ),
		/* translators: %s: a sum of money. */
		'pay'     => array( 'Pay %s USD now', 'Jetzt %s $ bezahlen' ),
		'payhow'  => array( 'The payment page of Stripe opens in a new window. This page looks every ten seconds whether the payment has come.', 'Die Zahlungsseite von Stripe öffnet sich in einem neuen Fenster. Diese Seite sieht alle zehn Sekunden nach, ob die Zahlung da ist.' ),
		/* translators: %s: a number of texts. */
		'credit'  => array( 'Your credit is enough for %s texts.', 'Ihr Guthaben reicht für %s Texte.' ),
		/* translators: %s: a number of texts. */
		'go'      => array( 'Yes, have %s texts written', 'Ja, %s Texte schreiben lassen' ),
		/* translators: %s: a sum of money. */
		'most'    => array( 'At most %s USD. Only what is written is paid.', 'Höchstens %s $. Bezahlt wird nur, was geschrieben wird.' ),
		'busy'    => array( 'The texts are being written, about sixty a minute. You can close this page; it goes on by itself.', 'Die Texte werden geschrieben, etwa sechzig in der Minute. Sie können diese Seite schließen, es geht von selbst weiter.' ),
		'pause'   => array( 'Nobody can look at the pictures just now. It is tried again by itself, half an hour from now at the latest. Only what is written is paid.', 'Gerade kann niemand die Bilder ansehen. Es wird von selbst wieder versucht, spätestens in einer halben Stunde. Bezahlt wird nur, was geschrieben ist.' ),
		'away'    => array( 'This website does not hand out its pictures to the service just now. It is tried again by itself, and nothing is lost. Only what is written is paid.', 'Diese Website gibt ihre Bilder dem Dienst gerade nicht heraus. Es wird von selbst wieder versucht, verloren geht nichts. Bezahlt wird nur, was geschrieben ist.' ),
		'few'     => array( 'Some pictures did not come yet, all the others are done. They are asked for again by themselves, within half an hour.', 'Einige Bilder kamen noch nicht, alle anderen sind fertig. Sie werden von selbst noch einmal geholt, innerhalb einer halben Stunde.' ),
		/* translators: %s: a number of pictures. */
		'again'   => array( 'Try once more to open %s pictures', '%s Bilder noch einmal öffnen lassen' ),
		'count'   => array( 'Texts laid into your media library:', 'Texte in Ihrer Mediathek:' ),
		'deco'    => array( 'decoration, left empty', 'Zierde, bleibt leer' ),
		'unsure'  => array( 'without a text, because the models did not agree', 'ohne Text, weil sich die Modelle nicht einig waren' ),
		'shut'    => array( 'could not be opened from outside', 'ließen sich von außen nicht öffnen' ),
		'bare'    => array( 'The free texts of today are given out, tomorrow there are new ones. The number is here all the same.', 'Die Gratistexte für heute sind vergeben, morgen gibt es neue. Die Zahl steht trotzdem hier.' ),
		/* translators: %s: a number of pictures. */
		'full'    => array( 'One work holds %s pictures. When these are done, end the work and begin again for the others; your credit goes along.', 'Eine Arbeit fasst %s Bilder. Wenn diese fertig sind, beenden Sie die Arbeit und beginnen für die übrigen neu; Ihr Guthaben geht mit.' ),
		'keys'    => array( 'Keys to your credit', 'Schlüssel zu Ihrem Guthaben' ),
		'keyhow'  => array( 'You need none of them here. They are yours: with a key you use what is left of a credit elsewhere as well, and a new work on this website takes it along by itself.', 'Hier brauchen Sie keinen davon. Sie gehören Ihnen: Mit einem Schlüssel nutzen Sie, was von einem Guthaben übrig ist, auch anderswo, und eine neue Arbeit auf dieser Website nimmt es von selbst mit.' ),
		/* translators: %s: a number of texts. */
		'lies'    => array( 'Credit for %s texts is left. It stays yours: its key remains on this page.', 'Es ist noch Guthaben für %s Texte übrig. Es bleibt Ihres: Der Schlüssel dazu bleibt auf dieser Seite stehen.' ),
		'look'    => array( 'Texts are written by a language model. Look over them; you change each one in the media library.', 'Die Texte schreibt ein Sprachmodell. Sehen Sie sie durch; jeden können Sie in der Mediathek ändern.' ),
		'last'    => array( 'The latest', 'Die neuesten' ),
		'edit'    => array( 'Change', 'Ändern' ),
		'auto'    => array( 'Describe every new picture by itself, at most so many a day:', 'Jedes neue Bild von selbst beschreiben, höchstens so viele am Tag:' ),
		'save'    => array( 'Save', 'Speichern' ),
		'autohow' => array( '1 cent each from your credit. With 0 it ends at once.', 'Je 1 Cent aus Ihrem Guthaben. Mit 0 endet es sofort.' ),
		'undo'    => array( 'Take away every text this plugin wrote', 'Alle Texte dieses Plugins wieder entfernen' ),
		'end'     => array( 'End the work and delete what the service kept of it', 'Arbeit beenden und beim Dienst löschen, was dazu gespeichert ist' ),
		'saved'   => array( 'Saved.', 'Gespeichert.' ),
		'undone'  => array( 'The texts are gone. What you changed yourself stays.', 'Die Texte sind entfernt. Was Sie selbst geändert haben, bleibt.' ),
		'ended'   => array( 'The work is ended. The texts stay in your media library.', 'Die Arbeit ist beendet. Die Texte bleiben in Ihrer Mediathek.' ),
		'sorry'   => array( 'That did not work:', 'Das hat nicht geklappt:' ),
		'offline' => array( 'mareliberum.dev did not answer. Please try again in a minute.', 'mareliberum.dev hat nicht geantwortet. Bitte in einer Minute noch einmal versuchen.' ),
		'closed'  => array( 'None of the pictures could be opened from outside. Is this website online and open to everybody?', 'Keines der Bilder ließ sich von außen öffnen. Ist diese Website online und für alle offen?' ),
		'rests'   => array( 'Your alt texts rest: the credit is used up, and new pictures wait.', 'Ihre Bildtexte ruhen: Das Guthaben ist verbraucht, und neue Bilder warten.' ),
		'later'   => array( 'Remind me in a week', 'In einer Woche erinnern' ),
		/* translators: %s: a number of pictures. */
		'one'     => array( '%s pictures have no alt text. Have three written for nothing.', '%s Bilder haben keinen Alternativtext. Drei Texte gibt es gratis.' ),
		'policy'  => array(
			'For pictures of this website alternative texts are written by a program (AI). The service is run by Oroboros, Daouda Ndiaye, Eulenbergstraße 22, 51065 Köln, Germany (Mare Liberum). It gets the public addresses and titles of our pictures and looks at them with language models at Hetzner in the EU; the pictures are not kept, addresses and texts until 60 days after the last use, while credit lies there 400 days after it at most. No data of visitors is sent.',
			'Für Bilder dieser Website schreibt ein Programm (KI) Alternativtexte. Dienstleister ist Oroboros, Daouda Ndiaye, Eulenbergstraße 22, 51065 Köln (Mare Liberum). Er erhält die öffentlichen Adressen und Titel unserer Bilder und lässt sie von Sprachmodellen bei Hetzner in der EU ansehen; die Bilder werden nicht gespeichert, Adressen und Texte bis 60 Tage nach der letzten Nutzung, solange Guthaben besteht höchstens 400 Tage danach. Daten von Besuchern werden dabei nicht übermittelt.',
		),
	);
	return isset( $w[ $key ] ) ? $w[ $key ][ $de ? 1 : 0 ] : $key;
}

/** The language of the texts: that of the website, or English where the service does not write it. */
function mlat_lang() {
	$l = strtolower( substr( get_locale(), 0, 2 ) );
	$l = in_array( $l, array( 'no', 'nn' ), true ) ? 'nb' : $l;
	return in_array( $l, explode( ' ', MLAT_TONGUES ), true ) ? $l : 'en';
}
/** A sum of money for so many texts, as the reader writes it. */
function mlat_usd( $n ) {
	return number_format_i18n( $n, 2 );
}

/** One call to the service: array( status, answer ), or a WP_Error when nobody answered. */
function mlat_call( $path, $body = null, $seconds = 25 ) {
	$args = array(
		'timeout'     => $seconds,
		'redirection' => 0,
		'headers'     => array( 'Accept' => 'application/json' ),
		'user-agent'  => 'MareLiberumAltText/1.0.0 (WordPress plugin)',
	);
	if ( null !== $body ) {
		$args['headers']['Content-Type'] = 'application/json';
		$args['body']                    = wp_json_encode( $body );
		$r                               = wp_remote_post( MLAT_SEA . $path, $args );
	} else {
		$r = wp_remote_get( MLAT_SEA . $path, $args );
	}
	if ( is_wp_error( $r ) ) {
		return $r;
	}
	$j = json_decode( wp_remote_retrieve_body( $r ), true );
	return array( (int) wp_remote_retrieve_response_code( $r ), is_array( $j ) ? $j : array() );
}
/** What the service said when it said no. */
function mlat_why( $r ) {
	return is_array( $r ) && ! empty( $r[1]['error']['message'] ) ? sanitize_text_field( $r[1]['error']['message'] ) : mlat_t( 'offline' );
}
/** A call about the work of this website; what it answers is kept as the state. */
function mlat_tell( $more, $seconds = 25 ) {
	$w = mlat_work();
	if ( ! $w ) {
		return array( 0, array() );
	}
	$r = null === $more ? mlat_call( '/alt/' . $w['job'] . '?t=' . rawurlencode( $w['token'] ), null, $seconds ) : mlat_call( '/alt/' . $w['job'], array_merge( array( 't' => $w['token'] ), $more ), $seconds );
	if ( ! is_wp_error( $r ) && $r[0] >= 200 && $r[0] < 300 ) {
		mlat_keep( $r[1] );
	}
	return $r;
}
/** The few numbers of an answer this plugin shows. */
function mlat_keep( $j ) {
	$s = get_option( MLAT_STATE );
	$s = is_array( $s ) ? $s : array( 'at' => 0, 'cursor' => 0 );

	$s['at']     = time();
	$s['busy']   = isset( $j['state'] ) && in_array( $j['state'], array( 'the texts are being written', 'the site is being read', 'the whole site is being counted' ), true ) ? 1 : 0;
	$s['rests']  = isset( $j['state'] ) && 'rests' === $j['state'] ? 1 : 0;
	$whose       = isset( $j['pause']['whose'] ) ? $j['pause']['whose'] : '';
	$s['pause']  = empty( $j['pause'] ) ? '' : ( 'the website' === $whose ? 'away' : ( 'some pictures' === $whose ? 'few' : 'pause' ) );
	$s['shut']   = isset( $j['written']['could_not_be_opened'] ) ? (int) $j['written']['could_not_be_opened'] : 0;
	$s['open']   = isset( $j['price']['pictures_left'] ) ? (int) $j['price']['pictures_left'] : 0;
	$s['credit'] = isset( $j['key']['texts_it_still_pays'] ) ? (int) $j['key']['texts_it_still_pays'] : ( isset( $j['key'] ) && is_string( $j['key'] ) && isset( $s['credit'] ) ? $s['credit'] : 0 );
	$s['done']   = isset( $j['your_yes']['written_so_far'] ) ? (int) $j['your_yes']['written_so_far'] : 0;
	$s['bare']   = empty( $j['free_texts'] ) ? 0 : 1;
	$s['pay']    = '';
	$s['paid']   = '';
	if ( ! empty( $j['waits_for_a_payment'] ) && is_array( $j['waits_for_a_payment'] ) ) {
		$p = end( $j['waits_for_a_payment'] );
		if ( ! empty( $p['your_person_pays_here'] ) && 0 === strpos( $p['your_person_pays_here'], 'https://buy.stripe.com/' ) ) {
			$s['pay']  = esc_url_raw( $p['your_person_pays_here'] );
			$s['paid'] = isset( $p['usd'] ) ? (float) $p['usd'] : 0.99;
		}
	}
	if ( ! empty( $j['load_credit'] ) && is_array( $j['load_credit'] ) ) {
		$s['packs'] = array();
		foreach ( array_slice( $j['load_credit'], 0, 5 ) as $p ) {
			$s['packs'][] = array( (float) $p['pay'], (int) $p['texts'] );
		}
	}
	update_option( MLAT_STATE, $s, false );
}

// ---- the pictures of this website.
/** Pictures without an alt text that were not looked at yet: their ids, and how many there are. */
function mlat_silent( $most = MLAT_PIECE ) {
	$q = new WP_Query(
		array(
			'post_type'      => 'attachment',
			'post_status'    => 'inherit',
			'post_mime_type' => array( 'image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif' ),
			'fields'         => 'ids',
			'posts_per_page' => $most,
			'orderby'        => 'ID',
			'order'          => 'DESC',
			'meta_query'     => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query -- only in the admin and in the background.
				'relation' => 'AND',
				array(
					'relation' => 'OR',
					array(
						'key'     => '_wp_attachment_image_alt',
						'compare' => 'NOT EXISTS',
					),
					array(
						'key'   => '_wp_attachment_image_alt',
						'value' => '',
					),
				),
				array(
					'key'     => MLAT_MARK,
					'compare' => 'NOT EXISTS',
				),
			),
		)
	);
	return array( array_map( 'intval', $q->posts ), (int) $q->found_posts );
}
/** One picture as the service wants it: its number, its public address, and the words that stand near it. */
function mlat_named( $id ) {
	$u = wp_get_attachment_image_url( $id, 'large' );
	if ( ! $u ) {
		return null;
	}
	$p     = get_post( $id );
	$file  = pathinfo( (string) get_attached_file( $id ), PATHINFO_FILENAME );
	$owner = $p && $p->post_parent ? get_post( $p->post_parent ) : null;
	if ( ! $owner ) {
		$l     = get_posts(
			array(
				'post_type'   => 'any',
				'post_status' => 'publish',
				'numberposts' => 1,
				'meta_key'    => '_thumbnail_id', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- only in the background.
				'meta_value'  => (string) $id, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value
			)
		);
		$owner = $l ? $l[0] : null;
	}
	$near = array();
	// A title that is only the name of the file says nothing; and what is not published is nobody's business.
	if ( $p && $p->post_title && sanitize_title( $p->post_title ) !== sanitize_title( $file ) ) {
		$near[] = $p->post_title;
	}
	if ( $p && $p->post_excerpt ) {
		$near[] = $p->post_excerpt;
	}
	$owner = $owner && 'publish' === $owner->post_status && ! $owner->post_password ? $owner : null;
	if ( $owner ) {
		$near[] = $owner->post_title;
	}
	$w = mlat_work();
	$x = array(
		'id'   => $id,
		'url'  => $u,
		'near' => mb_substr( wp_strip_all_tags( implode( '. ', array_unique( $near ) ) ), 0, 160 ),
	);
	if ( $owner ) {
		$x['page'] = (string) get_permalink( $owner );
	}
	// What stood here before the work began is written only after a yes, also when new pictures go by themselves.
	if ( ! $w || ! $p || strtotime( $p->post_date_gmt . ' UTC' ) < (int) $w['made'] ) {
		$x['old'] = true;
	}
	return $x;
}
/** The next piece of pictures without a text goes to the service. Says how many went, or what went wrong. */
function mlat_send() {
	$w = mlat_work();
	$s = get_option( MLAT_STATE );
	if ( ! $w || ! empty( $s['full'] ) ) {
		return 0;
	}
	list( $ids ) = mlat_silent();
	$l           = array_values( array_filter( array_map( 'mlat_named', $ids ) ) );
	if ( ! $l ) {
		return 0;
	}
	$r = mlat_tell( array( 'pictures' => $l ) );
	if ( is_wp_error( $r ) || $r[0] < 200 || $r[0] >= 300 ) {
		return $r;
	}
	return mlat_sent( $ids, $r[1] );
}
/** Which of the pictures that were sent are waited for now: not those the service could not take, and it says which. */
function mlat_sent( $ids, $j ) {
	$no   = isset( $j['not_taken'] ) && is_array( $j['not_taken'] ) ? $j['not_taken'] : array();
	$shut = isset( $no['no_public_address'] ) && is_array( $no['no_public_address'] ) ? array_map( 'intval', $no['no_public_address'] ) : array();
	$room = isset( $no['no_room'] ) && is_array( $no['no_room'] ) ? array_map( 'intval', $no['no_room'] ) : array();
	$n    = 0;
	foreach ( $ids as $id ) {
		if ( ! in_array( $id, $room, true ) ) {
			update_post_meta( $id, MLAT_MARK, in_array( $id, $shut, true ) ? 'closed' : 'sent' );
			++$n;
		}
	}
	if ( $room ) {
		$s         = get_option( MLAT_STATE );
		$s         = is_array( $s ) ? $s : array( 'cursor' => 0 );
		$s['full'] = isset( $no['one_work_holds'] ) ? (int) $no['one_work_holds'] : 1;
		update_option( MLAT_STATE, $s, false );
		return 0;
	}
	return $n;
}
/** What became of the pictures comes into the media library: the news since the last look, in the order they happened, so that none is missed however many pictures are still open. */
function mlat_fetch( $seconds = 25 ) {
	$w = mlat_work();
	$s = get_option( MLAT_STATE );
	if ( ! $w || ! is_array( $s ) ) {
		return;
	}
	for ( $k = 0; $k < 25; $k++ ) {
		$r = mlat_call( '/alt/' . $w['job'] . '/list?t=' . rawurlencode( $w['token'] ) . '&after=' . (int) $s['cursor'] . '&most=' . MLAT_PIECE, null, $seconds );
		if ( is_wp_error( $r ) || 200 !== $r[0] || ! isset( $r[1]['next'], $r[1]['in_all'], $r[1]['pictures'] ) || ! is_array( $r[1]['pictures'] ) ) {
			return;
		}
		foreach ( $r[1]['pictures'] as $x ) {
			// The same file can stand in the library more than once, a number for each language.
			$ids   = isset( $x['ids'] ) && is_array( $x['ids'] ) ? $x['ids'] : array( isset( $x['id'] ) ? $x['id'] : 0 );
			$state = isset( $x['state'] ) ? $x['state'] : 'open';
			$how   = array(
				'decoration'          => 'empty',
				'not sure'            => 'unsure',
				'could not be opened' => 'closed',
			);
			foreach ( array_map( 'intval', $ids ) as $id ) {
				if ( 'open' !== $state && $id && 'attachment' === get_post_type( $id ) ) {
					mlat_lay( $id, isset( $how[ $state ] ) ? $how[ $state ] : 'text', isset( $x['alt'] ) ? (string) $x['alt'] : '' );
				}
			}
		}
		$s['cursor'] = (int) $r[1]['next'];
		$t           = get_option( MLAT_STATE );
		$t           = is_array( $t ) ? $t : $s;
		$t['cursor'] = $s['cursor'];
		update_option( MLAT_STATE, $t, false );
		if ( $s['cursor'] >= (int) $r[1]['in_all'] ) {
			return;
		}
	}
}
/** One text, laid down: never over a text somebody else wrote. A text of ours gives way when its owner changed it on the page of the service. */
function mlat_lay( $id, $how, $alt ) {
	$alt  = trim( sanitize_text_field( $alt ) );
	$had  = trim( (string) get_post_meta( $id, '_wp_attachment_image_alt', true ) );
	$ours = '' !== $had && md5( $had ) === get_post_meta( $id, MLAT_WROTE, true );
	$mark = get_post_meta( $id, MLAT_MARK, true );
	if ( 'taken' === $mark || ( '' === $had && 'text' === $mark ) ) {
		return; // Taken away by its owner, here or with the button.
	}
	if ( 'text' === $how && '' !== $alt && ( '' === $had || $ours ) ) {
		update_post_meta( $id, '_wp_attachment_image_alt', wp_slash( $alt ) );
		update_post_meta( $id, MLAT_WROTE, md5( trim( $alt ) ) );
	}
	update_post_meta( $id, MLAT_MARK, $how );
}
/** The keys to credit that was paid here: array( key, sum, time ), the newest first. */
function mlat_keys( $new = null, $usd = 0 ) {
	$l = get_option( MLAT_KEYS );
	$l = is_array( $l ) ? $l : array();
	if ( is_string( $new ) && preg_match( '/^mls_[A-Za-z0-9_-]{20,80}$/', $new ) ) {
		array_unshift( $l, array( $new, (float) $usd, time() ) );
		$l = array_slice( $l, 0, 30 );
		update_option( MLAT_KEYS, $l, false );
	}
	return $l;
}
/** How many pictures carry a mark. */
function mlat_marked( $how, $most = 1 ) {
	$q = new WP_Query(
		array(
			'post_type'      => 'attachment',
			'post_status'    => 'inherit',
			'fields'         => 'ids',
			'posts_per_page' => $most,
			'orderby'        => 'ID',
			'order'          => 'DESC',
			'meta_key'       => MLAT_MARK, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- only in the admin.
			'meta_value'     => $how, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value
		)
	);
	return array( array_map( 'intval', $q->posts ), (int) $q->found_posts );
}

// ---- in the background: the rest of the library goes out, and what is written comes in.
add_action( 'mlat_turn', 'mlat_turn' );
function mlat_turn() {
	if ( ! mlat_work() ) {
		return;
	}
	$end = time() + 20;
	do {
		$n = mlat_send();
	} while ( is_int( $n ) && $n > 0 && time() < $end );
	mlat_tell( null );
	mlat_fetch();
	$s = get_option( MLAT_STATE );
	if ( ( is_int( $n ) && $n > 0 ) || ! empty( $s['busy'] ) ) {
		mlat_soon();
	}
}
function mlat_soon( $in = 45 ) {
	if ( mlat_work() && ! wp_next_scheduled( 'mlat_turn' ) ) {
		wp_schedule_single_event( time() + $in, 'mlat_turn' );
	}
}
// A new picture: with the switch on it goes out a minute later, when its title and its product are known.
add_action( 'add_attachment', 'mlat_new' );
function mlat_new( $id ) {
	$w = mlat_work();
	if ( $w && ! empty( $w['grow'] ) && wp_attachment_is_image( $id ) ) {
		mlat_soon( 60 );
	}
}

// ---- in the pages: WordPress writes the alt text into a post when the picture is put there. Where that was empty then, the text of the library stands in now.
add_filter( 'wp_content_img_tag', 'mlat_in_page', 10, 3 );
function mlat_in_page( $img, $context, $id ) {
	if ( ! $id || ! preg_match( '/^<img\s/i', $img ) || preg_match( '/\salt\s*=\s*(?:"[^"]+"|\'[^\']+\')/i', $img ) || ! get_post_meta( $id, MLAT_WROTE, true ) ) {
		return $img;
	}
	$alt = trim( (string) get_post_meta( $id, '_wp_attachment_image_alt', true ) );
	if ( '' === $alt ) {
		return $img;
	}
	$img = preg_replace( '/\salt\s*=\s*(?:""|\'\')/i', '', $img );
	return preg_replace( '/^<img\s/i', '<img alt="' . str_replace( array( '\\', '$' ), array( '\\\\', '\\$' ), esc_attr( $alt ) ) . '" ', $img, 1 );
}

// ---- the words for the privacy policy, where WordPress collects them.
add_action( 'admin_init', 'mlat_policy' );
function mlat_policy() {
	if ( function_exists( 'wp_add_privacy_policy_content' ) ) {
		wp_add_privacy_policy_content( 'Alt Text by Mare Liberum', wp_kses_post( wpautop( mlat_t( 'policy' ) ) ) );
	}
}

// ---- the page under Media.
add_action( 'admin_menu', 'mlat_menu' );
function mlat_menu() {
	add_media_page( mlat_t( 'title' ), mlat_t( 'title' ), 'manage_options', 'mare-liberum-alt-text', 'mlat_page' );
}
add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), 'mlat_links' );
function mlat_links( $links ) {
	array_unshift( $links, '<a href="' . esc_url( mlat_here() ) . '">' . esc_html( mlat_t( 'title' ) ) . '</a>' );
	return $links;
}
function mlat_here( $more = array() ) {
	return add_query_arg( array_merge( array( 'page' => 'mare-liberum-alt-text' ), $more ), admin_url( 'upload.php' ) );
}
add_action( 'admin_notices', 'mlat_notice' );
function mlat_notice() {
	$c = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
	if ( ! $c || ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$w = mlat_work();
	$s = get_option( MLAT_STATE );
	if ( ! $w && in_array( $c->id, array( 'plugins', 'upload' ), true ) ) {
		$n = get_transient( 'mlat_count' );
		if ( false === $n ) {
			list( , $n ) = mlat_silent( 1 );
			set_transient( 'mlat_count', $n, HOUR_IN_SECONDS );
		}
		if ( $n ) {
			echo '<div class="notice notice-info"><p>' . esc_html( mlat_t( 'title' ) ) . ': <a href="' . esc_url( mlat_here() ) . '">' . esc_html( sprintf( mlat_t( 'one' ), number_format_i18n( $n ) ) ) . '</a></p></div>';
		}
	} elseif ( $w && ! empty( $w['grow'] ) && ! empty( $s['rests'] ) && 'media_page_mare-liberum-alt-text' !== $c->id && (int) get_user_meta( get_current_user_id(), 'mlat_later', true ) < time() ) {
		echo '<div class="notice notice-warning"><p>' . esc_html( mlat_t( 'rests' ) ) . ' <a href="' . esc_url( mlat_here() ) . '">' . esc_html( mlat_t( 'title' ) ) . '</a></p>';
		mlat_form( 'later', mlat_t( 'later' ), 'button button-link' );
		echo '</div>';
	}
}
/** The beginning of a form: what it does, and that it comes from here. */
function mlat_begin( $what ) {
	echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="display:inline-block;margin:0 .5em .5em 0"><input type="hidden" name="action" value="mlat"><input type="hidden" name="what" value="' . esc_attr( $what ) . '">';
	wp_nonce_field( 'mlat_' . $what );
}
/** A form with one button. */
function mlat_form( $what, $label, $class = 'button', $value = '' ) {
	mlat_begin( $what );
	if ( '' !== $value ) {
		echo '<input type="hidden" name="value" value="' . esc_attr( $value ) . '">';
	}
	echo '<button class="' . esc_attr( $class ) . '">' . esc_html( $label ) . '</button></form>';
}
/** Some pictures with their texts. */
function mlat_shown( $ids ) {
	echo '<ul style="display:grid;grid-template-columns:repeat(auto-fill,minmax(15em,1fr));gap:1em;margin:1em 0">';
	foreach ( $ids as $id ) {
		$alt = (string) get_post_meta( $id, '_wp_attachment_image_alt', true );
		echo '<li style="background:#fff;border:1px solid #c3c4c7;padding:.8em;margin:0">' . wp_kses_post( wp_get_attachment_image( $id, 'medium', false, array( 'style' => 'width:100%;height:9em;object-fit:contain' ) ) ) . '<p style="margin:.6em 0 .3em">' . esc_html( $alt ) . '</p><a href="' . esc_url( (string) get_edit_post_link( $id ) ) . '">' . esc_html( mlat_t( 'edit' ) ) . '</a></li>';
	}
	echo '</ul>';
}

/** The keys, folded away: nobody needs them here, and nobody shall lose one. */
function mlat_show_keys( $keys ) {
	echo '<details style="margin:1em 0"><summary>' . esc_html( mlat_t( 'keys' ) ) . ' (' . esc_html( number_format_i18n( count( $keys ) ) ) . ')</summary><p style="max-width:46em">' . esc_html( mlat_t( 'keyhow' ) ) . '</p><ul>';
	foreach ( $keys as $k ) {
		echo '<li><code style="user-select:all">' . esc_html( $k[0] ) . '</code> · ' . esc_html( mlat_usd( $k[1] ) ) . ' $ · ' . esc_html( date_i18n( get_option( 'date_format' ), (int) $k[2] ) ) . '</li>';
	}
	echo '</ul></details>';
}
function mlat_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$w    = mlat_work();
	$told = get_transient( 'mlat_told_' . get_current_user_id() );
	echo '<div class="wrap"><h1>' . esc_html( mlat_t( 'title' ) ) . '</h1>';
	if ( is_array( $told ) ) {
		delete_transient( 'mlat_told_' . get_current_user_id() );
		echo '<div class="notice notice-' . ( empty( $told['ok'] ) ? 'error' : 'success' ) . '"><p>' . esc_html( $told['says'] ) . '</p></div>';
	}
	list( , $n ) = mlat_silent( 1 );
	if ( ! $w ) {
		echo '<p style="font-size:1.15em;max-width:46em">' . esc_html( mlat_t( 'lead' ) ) . '</p><p style="font-size:1.3em"><strong>' . esc_html( $n ? sprintf( mlat_t( 'silent' ), number_format_i18n( $n ) ) : mlat_t( 'none' ) ) . '</strong></p><p style="max-width:46em">' . esc_html( mlat_t( 'price' ) ) . '</p>';
		if ( $n ) {
			mlat_form( 'make', mlat_t( 'make' ), 'button button-primary button-hero' );
			echo '<p style="max-width:46em">' . esc_html( mlat_t( 'sends' ) ) . ' <a href="' . esc_url( MLAT_SEA . '/terms' ) . '" target="_blank" rel="noopener">' . esc_html( mlat_t( 'terms' ) ) . '</a> · <a href="' . esc_url( MLAT_SEA . '/privacy' ) . '" target="_blank" rel="noopener">' . esc_html( mlat_t( 'privacy' ) ) . '</a></p>';
		}
		if ( mlat_keys() ) {
			mlat_show_keys( mlat_keys() );
		}
		echo '</div>';
		return;
	}
	mlat_tell( null, 8 );
	mlat_fetch( 8 );
	$s                        = get_option( MLAT_STATE );
	$s                        = is_array( $s ) ? $s : array();
	$left                     = $n + ( isset( $s['open'] ) ? (int) $s['open'] : 0 );
	$can                      = isset( $s['credit'] ) ? (int) $s['credit'] : 0;
	list( $ids, $written )    = mlat_marked( 'text', 12 );
	list( , $deco )           = mlat_marked( 'empty' );
	list( , $unsure )         = mlat_marked( 'unsure' );
	list( , $shut )           = mlat_marked( 'closed' );
	$keys                     = mlat_keys();
	if ( ! empty( $s['busy'] ) || $n ) {
		mlat_soon( 5 );
	}
	if ( ! empty( $s['busy'] ) ) {
		echo '<p style="font-size:1.15em"><span class="spinner is-active" style="float:none;margin:0 .5em 0 0"></span>' . esc_html( mlat_t( ! empty( $s['pause'] ) && in_array( $s['pause'], array( 'pause', 'away', 'few' ), true ) ? $s['pause'] : 'busy' ) ) . '</p>';
	} elseif ( $left ) {
		echo '<p style="font-size:1.15em"><strong>' . esc_html( sprintf( mlat_t( 'open' ), number_format_i18n( $left ), mlat_usd( $left / 100 ) ) ) . '</strong></p>';
		if ( ! empty( $s['pay'] ) ) {
			echo '<p><a class="button button-primary button-hero" href="' . esc_url( $s['pay'] ) . '" target="_blank" rel="noopener noreferrer">' . esc_html( sprintf( mlat_t( 'pay' ), mlat_usd( $s['paid'] ) ) ) . '</a></p><p>' . esc_html( mlat_t( 'payhow' ) ) . '</p>';
		}
		if ( $can ) {
			$go = min( $can, $left );
			echo '<p>' . esc_html( sprintf( mlat_t( 'credit' ), number_format_i18n( $can ) ) ) . '</p>';
			mlat_form( 'go', sprintf( mlat_t( 'go' ), number_format_i18n( $go ) ), 'button button-primary button-hero', (string) $go );
			echo '<p>' . esc_html( sprintf( mlat_t( 'most' ), mlat_usd( $go / 100 ) ) ) . '</p>';
		}
		if ( $can < $left ) {
			echo '<p>' . esc_html( mlat_t( 'load' ) ) . '</p>';
			foreach ( ! empty( $s['packs'] ) ? $s['packs'] : array( array( 0.99, 100 ) ) as $k => $p ) {
				mlat_form( 'pay', sprintf( mlat_t( 'pack' ), mlat_usd( $p[0] ), number_format_i18n( $p[1] ) ), $k || $can || ! empty( $s['pay'] ) ? 'button' : 'button button-primary', (string) $p[0] );
			}
		}
	} else {
		echo '<p style="font-size:1.15em"><strong>' . esc_html( mlat_t( 'none' ) ) . '</strong></p>';
	}
	if ( ! empty( $s['bare'] ) && ! $written ) {
		echo '<p>' . esc_html( mlat_t( 'bare' ) ) . '</p>';
	}
	if ( ! empty( $s['full'] ) ) {
		echo '<p><strong>' . esc_html( sprintf( mlat_t( 'full' ), number_format_i18n( $s['full'] ) ) ) . '</strong></p>';
	}
	if ( $written || $deco || $unsure || $shut ) {
		echo '<hr><p>' . esc_html( mlat_t( 'count' ) ) . ' <strong>' . esc_html( number_format_i18n( $written ) ) . '</strong>' . ( $deco ? ' · ' . esc_html( number_format_i18n( $deco ) . ' ' . mlat_t( 'deco' ) ) : '' ) . ( $unsure ? ' · ' . esc_html( number_format_i18n( $unsure ) . ' ' . mlat_t( 'unsure' ) ) : '' ) . ( $shut ? ' · ' . esc_html( number_format_i18n( $shut ) . ' ' . mlat_t( 'shut' ) ) : '' ) . '</p><p>' . esc_html( mlat_t( 'look' ) ) . '</p>';
		if ( empty( $s['busy'] ) && ! empty( $s['shut'] ) && $can ) {
			mlat_form( 'again', sprintf( mlat_t( 'again' ), number_format_i18n( $s['shut'] ) ) );
		}
		if ( $ids ) {
			echo '<h2>' . esc_html( mlat_t( $written > 3 ? 'last' : 'first' ) ) . '</h2>';
			mlat_shown( $ids );
		}
	}
	if ( $can || ! empty( $w['grow'] ) ) {
		mlat_begin( 'auto' );
		echo '<p><label>' . esc_html( mlat_t( 'auto' ) ) . ' <input type="number" name="value" min="0" max="500" class="small-text" value="' . esc_attr( isset( $w['grow'] ) ? (string) $w['grow'] : '20' ) . '"></label> <button class="button">' . esc_html( mlat_t( 'save' ) ) . '</button><br><span class="description">' . esc_html( mlat_t( 'autohow' ) ) . '</span></p></form>';
	}
	echo '<hr>';
	if ( $written ) {
		mlat_form( 'undo', mlat_t( 'undo' ) );
	}
	if ( $keys ) {
		mlat_show_keys( $keys );
	}
	if ( $can ) {
		echo '<p>' . esc_html( sprintf( mlat_t( 'lies' ), number_format_i18n( $can ) ) ) . '</p>';
	}
	mlat_form( 'end', mlat_t( 'end' ), 'button button-link-delete' );
	echo '</div>';
	if ( ! empty( $s['busy'] ) || ! empty( $s['pay'] ) ) {
		wp_print_inline_script_tag( 'setTimeout(function(){location.replace(' . wp_json_encode( mlat_here() ) . ')},10000)' );
	}
}

// ---- what the buttons do.
add_action( 'admin_post_mlat', 'mlat_do' );
function mlat_do() {
	$what = isset( $_POST['what'] ) ? sanitize_key( wp_unslash( $_POST['what'] ) ) : '';
	if ( ! current_user_can( 'manage_options' ) || ! in_array( $what, array( 'make', 'pay', 'go', 'again', 'auto', 'undo', 'later', 'end' ), true ) ) {
		wp_die( esc_html__( 'Sorry, you are not allowed to do that.' ), 403 ); // phpcs:ignore WordPress.WP.I18n.MissingArgDomain -- the words of WordPress itself.
	}
	check_admin_referer( 'mlat_' . $what );
	$value = isset( $_POST['value'] ) ? sanitize_text_field( wp_unslash( $_POST['value'] ) ) : '';
	$w     = mlat_work();
	$tell  = null;
	$r     = null;
	if ( 'make' === $what && ! $w ) {
		list( $ids ) = mlat_silent();
		$l           = array_values( array_filter( array_map( 'mlat_named', $ids ) ) );
		$r           = mlat_call(
			'/alt',
			array(
				'site'     => home_url( '/' ),
				'lang'     => mlat_lang(),
				'from'     => 'wordpress',
				'pictures' => $l,
			),
			30
		);
		if ( ! is_wp_error( $r ) && 201 === $r[0] && ! empty( $r[1]['job'] ) && ! empty( $r[1]['yours'] ) && preg_match( '/[?&]t=([A-Za-z0-9_-]{20,80})/', $r[1]['yours'], $m ) ) {
			update_option(
				MLAT_WORK,
				array(
					'job'   => sanitize_text_field( $r[1]['job'] ),
					'token' => $m[1],
					'made'  => time(),
				),
				false
			);
			delete_option( MLAT_STATE );
			mlat_keep( $r[1] );
			mlat_sent( $ids, $r[1] );
			mlat_fetch();
			mlat_soon( 5 );
			// Credit from a work before this one goes along: the oldest is laid down first, so that the newest pays first and the others wait behind it.
			$keys = empty( $r[1]['trouble'] ) ? array_reverse( mlat_keys() ) : array();
			foreach ( $keys as $k ) {
				mlat_tell( array( 'key' => $k[0] ) );
			}
			// None of the pictures could be opened from outside: the work ends at once, and nobody is asked to pay.
			if ( ! empty( $r[1]['trouble'] ) ) {
				mlat_call( '/alt/' . $r[1]['job'], array( 't' => $m[1], 'end' => true, 'anyway' => true ) );
				mlat_forget();
				$tell = array( 'ok' => false, 'says' => mlat_t( 'closed' ) );
			}
			$r = null;
		}
	} elseif ( 'pay' === $what && $w ) {
		$r = mlat_tell( array( 'pay' => (float) $value ) );
		if ( is_array( $r ) && 201 === $r[0] ) {
			mlat_keys( isset( $r[1]['key'] ) ? $r[1]['key'] : null, (float) $value );
			$r = null;
		}
	} elseif ( 'go' === $what && $w ) {
		// How many were written when this yes was said goes along, so that a button pressed twice is one yes.
		$s = get_option( MLAT_STATE );
		$r = mlat_tell( array( 'most' => max( 1, (int) $value ), 'after' => isset( $s['done'] ) ? (int) $s['done'] : 0 ) );
		if ( is_array( $r ) && 200 === $r[0] ) {
			mlat_soon( 20 );
			$r = null;
		}
	} elseif ( 'again' === $what && $w ) {
		// What could not be opened is asked for once more, within what was agreed; what does not come again costs nothing.
		$r = mlat_tell( array( 'again' => true ) );
		if ( is_array( $r ) && 200 === $r[0] ) {
			mlat_soon( 20 );
			$r = null;
		}
	} elseif ( 'auto' === $what && $w ) {
		$n = min( 500, max( 0, (int) $value ) );
		$r = mlat_tell( array( 'grow' => $n ) );
		if ( is_array( $r ) && 200 === $r[0] ) {
			$w['grow'] = $n;
			update_option( MLAT_WORK, $w, false );
			$tell = array( 'ok' => true, 'says' => mlat_t( 'saved' ) );
			$r    = null;
		}
	} elseif ( 'undo' === $what ) {
		mlat_undo();
		$tell = array( 'ok' => true, 'says' => mlat_t( 'undone' ) );
	} elseif ( 'later' === $what ) {
		update_user_meta( get_current_user_id(), 'mlat_later', time() + WEEK_IN_SECONDS );
	} elseif ( 'end' === $what && $w ) {
		$r = mlat_call( '/alt/' . $w['job'], array( 't' => $w['token'], 'end' => true, 'anyway' => true ) );
		if ( ! is_wp_error( $r ) && ( 200 === $r[0] || 404 === $r[0] ) ) {
			mlat_forget();
			$tell = array( 'ok' => true, 'says' => mlat_t( 'ended' ) );
			$r    = null;
		}
	}
	if ( null !== $r ) {
		$tell = array( 'ok' => false, 'says' => mlat_t( 'sorry' ) . ' ' . mlat_why( $r ) );
	}
	if ( $tell ) {
		set_transient( 'mlat_told_' . get_current_user_id(), $tell, 60 );
	}
	wp_safe_redirect( 'later' === $what && wp_get_referer() ? wp_get_referer() : mlat_here() );
	exit;
}
/** Every text this plugin wrote goes away again, unless somebody changed it since. The mark stays: these pictures are not sent a second time. */
function mlat_undo() {
	do {
		$l = get_posts(
			array(
				'post_type'   => 'attachment',
				'post_status' => 'inherit',
				'numberposts' => 200,
				'fields'      => 'ids',
				'meta_key'    => MLAT_WROTE, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- once, when the button is pressed.
			)
		);
		foreach ( $l as $id ) {
			$alt = (string) get_post_meta( $id, '_wp_attachment_image_alt', true );
			if ( md5( $alt ) === get_post_meta( $id, MLAT_WROTE, true ) ) {
				delete_post_meta( $id, '_wp_attachment_image_alt' );
				update_post_meta( $id, MLAT_MARK, 'taken' );
			}
			delete_post_meta( $id, MLAT_WROTE );
		}
	} while ( count( $l ) === 200 );
}
/** Everything this plugin keeps here, but the texts: they belong to the website. */
function mlat_forget() {
	delete_option( MLAT_WORK );
	delete_option( MLAT_STATE );
	delete_transient( 'mlat_count' );
	wp_clear_scheduled_hook( 'mlat_turn' );
	delete_metadata( 'post', 0, MLAT_MARK, 'sent', true );
	delete_metadata( 'user', 0, 'mlat_later', '', true );
}

// ---- gone is gone: whoever deletes the plugin deletes what was kept of it, there and here. The texts stay.
register_deactivation_hook( __FILE__, 'mlat_rest' );
function mlat_rest() {
	wp_clear_scheduled_hook( 'mlat_turn' );
}
register_uninstall_hook( __FILE__, 'mlat_gone' );
function mlat_gone() {
	$w = mlat_work();
	$s = get_option( MLAT_STATE );
	if ( $w ) {
		mlat_call( '/alt/' . $w['job'], array( 't' => $w['token'], 'end' => true, 'anyway' => true ) );
	}
	// Paid credit is not thrown away with the plugin: while something is left of it, its key stays in the options, and a new installation finds it.
	if ( empty( $s['credit'] ) ) {
		delete_option( MLAT_KEYS );
	}
	mlat_forget();
	delete_metadata( 'post', 0, MLAT_MARK, '', true );
	delete_metadata( 'post', 0, MLAT_WROTE, '', true );
}
