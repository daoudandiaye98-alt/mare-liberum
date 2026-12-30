<?php
/**
 * Plugin Name:       Front Desk by Mare Liberum
 * Plugin URI:        https://mareliberum.dev/frontdesk
 * Description:       Your website answers its visitors, out of what stands on its own pages. You pay 0.49 USD for a question that was settled and nothing else; the first 10 are free.
 * Version:           1.0.0
 * Requires at least: 5.8
 * Requires PHP:      7.2
 * Author:            Mare Liberum
 * Author URI:        https://mareliberum.dev
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       mare-liberum-front-desk
 *
 * Nothing leaves this website before an administrator presses the button on Settings > Front Desk.
 * After that the plugin does five things: it puts one script into the pages, it tells the desk that
 * something was published (so that its answers are never older than the website), it mails what a
 * visitor writes for a person to the address of the administrator, it shows him on the dashboard what
 * was asked and whether the desk rests, and it hands over the words for the privacy policy.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'MLFD_SEA' ) ) {
	define( 'MLFD_SEA', 'https://mareliberum.dev' );
}
define( 'MLFD_OPTION', 'mlfd_desk' ); // The desk: id, token, shown or not.
define( 'MLFD_IN', 'mlfd_in' );       // The secret in the address the desk writes to.
define( 'MLFD_STATE', 'mlfd_state' ); // What the desk said about itself the last time.

/**
 * The desk of this website: its id, the token of its owner and whether it is shown; null when there is none.
 */
function mlfd_desk() {
	$d = get_option( MLFD_OPTION );
	if ( ! is_array( $d ) || empty( $d['desk'] ) || empty( $d['token'] ) || ! preg_match( '/^fd_[a-z2-9]{14}$/', $d['desk'] ) ) {
		return null;
	}
	return $d;
}

/** The address where the owner sees questions and answers, lays down a key and changes the settings. */
function mlfd_list( $d ) {
	return MLFD_SEA . '/frontdesk/' . $d['desk'] . '?t=' . rawurlencode( $d['token'] );
}

/** German where the administrator reads German, else English. */
function mlfd_t( $key ) {
	$de = 0 === strpos( function_exists( 'get_user_locale' ) && is_admin() ? get_user_locale() : get_locale(), 'de' );
	$w  = array(
		'title'   => array( 'Front Desk', 'Tresen' ),
		'lead'    => array( 'Your visitors ask, your website answers: out of what stands on your own pages, and with the place it stands at. What your pages do not say goes to you.', 'Ihre Besucher fragen, Ihre Website antwortet: mit dem, was auf Ihren eigenen Seiten steht, und mit der Stelle, an der es steht. Was dort nicht steht, geht an Sie.' ),
		'price'   => array( 'You pay 0.49 USD for a question that was settled and nothing else. The first 10 are free. No account, no subscription.', 'Sie zahlen 0,49 $ für eine gelöste Frage, sonst nichts. Die ersten 10 sind frei. Kein Konto, kein Abo.' ),
		'make'    => array( 'Set up the desk for', 'Tresen aufstellen für' ),
		'sends'   => array( 'With this button the address, the name and the language of this website go to mareliberum.dev (Oroboros, Cologne, Germany). It then reads the public pages, as far as your robots.txt allows.', 'Mit diesem Knopf gehen Adresse, Name und Sprache dieser Website an mareliberum.dev (Oroboros, Köln). Dort werden dann die öffentlichen Seiten gelesen, soweit Ihre robots.txt es erlaubt.' ),
		'terms'   => array( 'Terms', 'AGB' ),
		'privacy' => array( 'Privacy', 'Datenschutz' ),
		'have'    => array( 'You have a desk already? Paste the address of your list here:', 'Sie haben schon einen Tresen? Fügen Sie hier die Adresse Ihrer Liste ein:' ),
		'take'    => array( 'Use this desk', 'Diesen Tresen nehmen' ),
		'on'      => array( 'The desk answers on your website.', 'Der Tresen antwortet auf Ihrer Website.' ),
		'off'     => array( 'The desk is set up, but not shown on your website.', 'Der Tresen ist aufgestellt, wird aber auf Ihrer Website nicht gezeigt.' ),
		'open'    => array( 'Questions, answers and settings', 'Fragen, Antworten und Einstellungen' ),
		'try'     => array( 'Try it', 'Ausprobieren' ),
		'hide'    => array( 'Do not show it', 'Nicht zeigen' ),
		'show'    => array( 'Show it on the website', 'Auf der Website zeigen' ),
		'again'   => array( 'Read my pages again', 'Meine Seiten neu lesen' ),
		'fresh'   => array( 'When you publish or change a page, the desk reads your website again by itself, about ten minutes later.', 'Wenn Sie eine Seite veröffentlichen oder ändern, liest der Tresen Ihre Website etwa zehn Minuten später von selbst neu.' ),
		'every'   => array( 'The desk on every channel', 'Der Tresen auf allen Kanälen' ),
		'mailto'  => array( 'Put this link into your automatic mail reply, and it opens the desk at once:', 'Dieser Link in Ihrer automatischen E-Mail-Antwort öffnet den Tresen sofort:' ),
		'more'    => array( 'Ready texts for mail, WhatsApp, Instagram and Facebook, and a QR code for paper, stand behind the button "Questions, answers and settings".', 'Fertige Texte für E-Mail, WhatsApp, Instagram und Facebook und ein QR-Code für Papier stehen hinter dem Knopf „Fragen, Antworten und Einstellungen“.' ),
		'code'    => array( 'In the middle of a page: the shortcode [mare_desk] shows a box with questions your website answers.', 'Mitten auf einer Seite: Der Kurzcode [mare_desk] zeigt einen Kasten mit Fragen, die Ihre Website beantwortet.' ),
		'boxon'   => array( 'Show this box under every product', 'Diesen Kasten unter jedem Produkt zeigen' ),
		'boxoff'  => array( 'Do not show the box under products', 'Den Kasten unter Produkten nicht mehr zeigen' ),
		'words'   => array( 'The words for your privacy policy stand under Settings > Privacy > Policy Guide.', 'Der Text für Ihre Datenschutzerklärung steht unter Einstellungen > Datenschutz > Leitfaden.' ),
		'end'     => array( 'Remove the desk and everything kept of it', 'Tresen entfernen, mit allem, was dazu gespeichert ist' ),
		/* translators: %s: a number of cases. */
		'lies'    => array( 'Credit for %s cases still lies at the desk. Once the desk is gone you reach it only with the key that was shown when you paid.', 'Am Tresen liegt noch Guthaben für %s Fälle. Ist der Tresen weg, kommen Sie nur noch mit dem Schlüssel daran, der beim Bezahlen gezeigt wurde.' ),
		'anyway'  => array( 'Remove it all the same', 'Trotzdem entfernen' ),
		'unpaid'  => array( 'A payment page for this desk is still open. Whoever pays there after the desk is gone reaches the credit only with the key that stands beside the button.', 'Zu diesem Tresen ist noch eine Zahlungsseite offen. Wer dort nach dem Entfernen bezahlt, erreicht das Guthaben nur noch mit dem Schlüssel, der neben dem Knopf zum Bezahlen steht.' ),
		'kept'    => array( 'The plugin was deleted. Your front desk still holds credit, so it was not taken down. This is its address, with your list and your settings; there you load the line anew or take the desk down:', 'Das Plugin wurde gelöscht. An Ihrem Tresen liegt noch Guthaben, deshalb wurde er nicht abgebaut. Das ist seine Adresse, mit Ihrer Liste und den Einstellungen; dort holen Sie die Zeile wieder oder bauen den Tresen ab:' ),
		'made'    => array( 'Done. The desk is reading your pages now; it answers in about half a minute.', 'Fertig. Der Tresen liest gerade Ihre Seiten und antwortet in etwa einer halben Minute.' ),
		'saved'   => array( 'Saved.', 'Gespeichert.' ),
		'read'    => array( 'The desk reads your pages again.', 'Der Tresen liest Ihre Seiten neu.' ),
		'ended'   => array( 'The desk is gone, with everything that was kept of it.', 'Der Tresen ist entfernt, mit allem, was dazu gespeichert war.' ),
		'sorry'   => array( 'That did not work:', 'Das hat nicht geklappt:' ),
		'nolist'  => array( 'This is not the address of a list. It begins with', 'Das ist nicht die Adresse einer Liste. Sie beginnt mit' ),
		'offline' => array( 'mareliberum.dev did not answer. Please try again in a minute.', 'mareliberum.dev hat nicht geantwortet. Bitte in einer Minute noch einmal versuchen.' ),
		'asked'   => array( 'settled', 'gelöst' ),
		'quiet'   => array( 'answered without a word back (costs nothing)', 'beantwortet ohne Rückmeldung (kostet nichts)' ),
		'left'    => array( 'free cases left', 'freie Fälle übrig' ),
		'onkey'   => array( 'cases on the key', 'Fälle auf dem Schlüssel' ),
		'waits'   => array( 'asked while the desk rested', 'gefragt, während der Tresen ruhte' ),
		'missing' => array( 'Visitors asked for this, and your website does not say it:', 'Danach fragten Besucher, und Ihre Website sagt es nicht:' ),
		'rests'   => array( 'Your front desk rests: the free cases are used. It goes on for 0.49 USD for a question that was settled, without a subscription.', 'Ihr Tresen ruht: Die freien Fälle sind verbraucht. Weiter geht es für 0,49 $ je gelöster Frage, ohne Abo.' ),
		'go'      => array( 'Lay down credit', 'Guthaben hinterlegen' ),
		'later'   => array( 'Remind me in a week', 'In einer Woche erinnern' ),
		'subject' => array( 'A visitor of your website writes', 'Ein Besucher Ihrer Website schreibt' ),
		'told'    => array( 'Your front desk', 'Ihr Tresen' ),
		'reach'   => array( 'Can be reached:', 'Zu erreichen:' ),
		'before'  => array( 'Asked before:', 'Vorher gefragt:' ),
		'answer'  => array( 'You can answer this mail directly.', 'Sie können direkt auf diese Mail antworten.' ),
		'mails'   => array( 'What a visitor writes for a person goes to', 'Was ein Besucher für einen Menschen schreibt, geht an' ),
		'nomail'  => array( 'What a visitor writes for a person does not arrive here yet: the desk could not reach the REST interface of this website. Until it does, visitors read how you are reached according to your contact page.', 'Was ein Besucher für einen Menschen schreibt, kommt hier noch nicht an: Der Tresen erreicht die REST-Schnittstelle dieser Website nicht. Solange lesen Besucher, wie Sie laut Ihrer Kontaktseite zu erreichen sind.' ),
		'link'    => array( 'Try to connect again', 'Noch einmal verbinden' ),
		'one'     => array( 'One click is left: set up your desk.', 'Ein Klick fehlt noch: Tresen aufstellen.' ),
		'policy'  => array(
			'On this website a program (AI) answers questions of visitors out of the texts of this website. The service is run by Oroboros, Daouda Ndiaye, Eulenbergstraße 22, 51065 Köln, Germany (Mare Liberum). What you write into the panel, and the text of the message field of our contact form when you lay it into the panel with "Check at once" and send it, is processed on servers in the EU; a language model at Hetzner in the EU words the answer. We see questions and answers for 30 days, without an IP address, and whether you came over a link in a mail, a messenger or on paper; please do not write a name into them. Against misuse the service counts how often was asked, under a name for the network that is drawn anew every day, and deletes this after two days. What you leave for a person goes straight to us and is not kept by the service. No cookies are set. The legal basis is our legitimate interest in answering questions quickly (Art. 6(1)(f) GDPR).',
			'Auf dieser Website beantwortet ein Programm (KI) Fragen der Besucher aus den Texten dieser Website. Dienstleister ist Oroboros, Daouda Ndiaye, Eulenbergstraße 22, 51065 Köln (Mare Liberum). Verarbeitet wird, was Sie in das Fenster schreiben, und der Text des Nachrichtenfelds unseres Kontaktformulars, wenn Sie ihn dort mit „Sofort nachsehen“ in das Fenster legen und absenden, auf Servern in der EU; die Antwort formuliert ein Sprachmodell bei Hetzner in der EU. Fragen und Antworten sehen wir 30 Tage lang, ohne IP-Adresse, dazu, ob Sie über einen Link aus einer E-Mail, einem Messenger oder von Papier kamen; bitte schreiben Sie keinen Namen hinein. Gegen Missbrauch zählt der Dienstleister unter einer täglich neu ausgelosten Kennung des Netzes, wie oft gefragt wurde, und löscht das nach zwei Tagen. Was Sie für einen Menschen hinterlassen, geht direkt an uns und wird beim Dienstleister nicht gespeichert. Es werden keine Cookies gesetzt. Rechtsgrundlage ist unser berechtigtes Interesse, Fragen schnell zu beantworten (Art. 6 Abs. 1 lit. f DSGVO).',
		),
	);
	return isset( $w[ $key ] ) ? $w[ $key ][ $de ? 1 : 0 ] : $key;
}

/** One call to the sea: array( status, answer ), or a WP_Error when nobody answered. */
function mlfd_call( $path, $body = null, $seconds = 20 ) {
	$args = array(
		'timeout'     => $seconds,
		'redirection' => 0,
		'headers'     => array( 'Accept' => 'application/json' ),
		'user-agent'  => 'MareLiberumFrontDesk/1.0.0 (WordPress plugin)',
	);
	if ( null !== $body ) {
		$args['headers']['Content-Type'] = 'application/json';
		$args['body']                    = wp_json_encode( $body );
		$r                               = wp_remote_post( MLFD_SEA . $path, $args );
	} else {
		$r = wp_remote_get( MLFD_SEA . $path, $args );
	}
	if ( is_wp_error( $r ) ) {
		return $r;
	}
	$j = json_decode( wp_remote_retrieve_body( $r ), true );
	return array( (int) wp_remote_retrieve_response_code( $r ), is_array( $j ) ? $j : array() );
}

/** Desk and token out of the address of a list, or null. */
function mlfd_from_list( $url ) {
	$url = trim( (string) $url );
	if ( 0 !== strpos( $url, MLFD_SEA . '/frontdesk/' ) || ! preg_match( '#/frontdesk/(fd_[a-z2-9]{14})\?(.*)$#', $url, $m ) ) {
		return null;
	}
	parse_str( $m[2], $q );
	return empty( $q['t'] ) || ! is_string( $q['t'] ) || ! preg_match( '/^[A-Za-z0-9_-]{20,80}$/', $q['t'] ) ? null : array(
		'desk'  => $m[1],
		'token' => $q['t'],
	);
}

// ---- the website: one script, at the end of the page, loaded beside everything else.
add_action( 'wp_enqueue_scripts', 'mlfd_enqueue' );
function mlfd_enqueue() {
	$d = mlfd_desk();
	if ( ! $d || empty( $d['on'] ) ) {
		return;
	}
	// The address names the desk and the service keeps it current, so there is no version to add.
	wp_enqueue_script( 'mare-liberum-front-desk', MLFD_SEA . '/frontdesk/' . $d['desk'] . '.js', array(), null, array( 'in_footer' => true, 'strategy' => 'async' ) ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion
}

// ---- a box with questions in the middle of a page: by shortcode anywhere, and under every product of WooCommerce when the administrator says so. The script fills it; without it there is nothing to see.
add_shortcode( 'mare_desk', 'mlfd_box' );
function mlfd_box() {
	$d = mlfd_desk();
	return $d && ! empty( $d['on'] ) ? '<div data-mare-desk></div>' : '';
}
add_action( 'woocommerce_after_add_to_cart_form', 'mlfd_product' );
function mlfd_product() {
	$d = mlfd_desk();
	if ( $d && ! empty( $d['on'] ) && ! empty( $d['product'] ) ) {
		echo '<div data-mare-desk style="margin:1.5em 0"></div>';
	}
}

// ---- something was published, changed or taken back: the desk reads the pages again, once for all changes of ten minutes.
add_action( 'transition_post_status', 'mlfd_changed', 10, 3 );
function mlfd_changed( $new, $old, $post ) {
	if ( ( 'publish' !== $new && 'publish' !== $old ) || ! mlfd_desk() || ! is_post_type_viewable( $post->post_type ) ) {
		return;
	}
	if ( ! wp_next_scheduled( 'mlfd_read_again' ) ) {
		wp_schedule_single_event( time() + 10 * MINUTE_IN_SECONDS, 'mlfd_read_again' );
	}
}
add_action( 'mlfd_read_again', 'mlfd_read_again' );
function mlfd_read_again() {
	$d = mlfd_desk();
	return $d ? mlfd_call( '/frontdesk/' . $d['desk'], array( 't' => $d['token'], 'read_again' => true ) ) : null;
}

// ---- what a visitor writes for a person, and what the desk has to say to its owner: it comes in here and goes on as a mail.
/** The address the desk writes to, with a secret only the desk knows; none without https. */
function mlfd_address() {
	$k = get_option( MLFD_IN );
	if ( ! is_string( $k ) || strlen( $k ) < 32 ) {
		$k = wp_generate_password( 40, false );
		update_option( MLFD_IN, $k, false );
	}
	$u = add_query_arg( 'k', $k, rest_url( 'mlfd/v1/in' ) );
	return 0 === strpos( $u, 'https://' ) ? $u : null;
}
add_action( 'rest_api_init', 'mlfd_routes' );
function mlfd_routes() {
	register_rest_route(
		'mlfd/v1',
		'/in',
		array(
			'methods'             => 'POST',
			'callback'            => 'mlfd_in',
			'permission_callback' => 'mlfd_knows',
		)
	);
}
function mlfd_knows( $request ) {
	$k = get_option( MLFD_IN );
	return mlfd_desk() && is_string( $k ) && strlen( $k ) >= 32 && hash_equals( $k, (string) $request->get_param( 'k' ) );
}
function mlfd_in( $request ) {
	$m    = $request->get_json_params();
	$m    = is_array( $m ) ? $m : array();
	$type = isset( $m['type'] ) && is_string( $m['type'] ) ? $m['type'] : '';
	$text = function ( $key, $most ) use ( $m ) {
		return isset( $m[ $key ] ) && is_string( $m[ $key ] ) ? mb_substr( sanitize_textarea_field( $m[ $key ] ), 0, $most ) : '';
	};
	if ( 'mare.frontdesk.hello' === $type ) {
		// The desk asks whether messages may come here. This website asked for them itself, so it says yes.
		$yes = isset( $m['yes'] ) && is_string( $m['yes'] ) ? $m['yes'] : '';
		if ( 0 === strpos( $yes, MLFD_SEA . '/frontdesk/yes?' ) ) {
			mlfd_call( substr( $yes, strlen( MLFD_SEA ) ) );
		}
		return array( 'heard' => true );
	}
	if ( 'mare.frontdesk.message' !== $type && 'mare.frontdesk.notice' !== $type ) {
		return new WP_Error( 'mlfd_unknown', 'not understood', array( 'status' => 400 ) );
	}
	$site  = wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES );
	$heads = array();
	if ( 'mare.frontdesk.message' === $type ) {
		$reach = $text( 'reach', 200 );
		$body  = $text( 'says', 2000 ) . "\n\n" . mlfd_t( 'reach' ) . ' ' . $reach . "\n" . mlfd_t( 'before' ) . ' ' . $text( 'asked', 500 );
		if ( is_email( $reach ) ) {
			$heads[] = 'Reply-To: ' . $reach;
			$body   .= "\n\n" . mlfd_t( 'answer' );
		}
		$sent = wp_mail( get_option( 'admin_email' ), '[' . $site . '] ' . mlfd_t( 'subject' ), $body, $heads );
	} else {
		$d    = mlfd_desk();
		$sent = wp_mail( get_option( 'admin_email' ), '[' . $site . '] ' . mlfd_t( 'told' ), $text( 'says', 1000 ) . "\n\n" . mlfd_list( $d ), $heads );
		delete_option( MLFD_STATE );
	}
	// Said as it is: when the mail did not go out, the visitor hears that his words did not arrive.
	return $sent ? array( 'sent' => true ) : new WP_Error( 'mlfd_mail', 'the mail could not be sent', array( 'status' => 502 ) );
}

// ---- what the desk says about itself, looked up when an administrator is here, at most once an hour and never while he waits.
add_action( 'admin_init', 'mlfd_glance' );
function mlfd_glance() {
	$s = get_option( MLFD_STATE );
	if ( mlfd_desk() && current_user_can( 'manage_options' ) && ( ! is_array( $s ) || $s['at'] < time() - HOUR_IN_SECONDS ) && ! wp_next_scheduled( 'mlfd_look' ) ) {
		wp_schedule_single_event( time(), 'mlfd_look' );
	}
}
add_action( 'mlfd_look', 'mlfd_look' );
function mlfd_look( $seconds = 20 ) {
	$d = mlfd_desk();
	$r = $d ? mlfd_call( '/frontdesk/' . $d['desk'] . '/cases?t=' . rawurlencode( $d['token'] ), null, max( 1, (int) $seconds ) ) : null;
	if ( ! $d || is_wp_error( $r ) || 200 !== $r[0] ) {
		return;
	}
	$j    = $r[1];
	$open = array();
	$mail = isset( $j['messages'] ) && is_array( $j['messages'] ) ? $j['messages'] : array();
	foreach ( isset( $j['not_on_the_site'] ) && is_array( $j['not_on_the_site'] ) ? array_slice( $j['not_on_the_site'], 0, 5 ) : array() as $x ) {
		$open[] = sanitize_text_field( isset( $x['asked'] ) ? $x['asked'] : '' );
	}
	update_option(
		MLFD_STATE,
		array(
			'at'      => time(),
			'rests'   => isset( $j['state'] ) && 'rests' === $j['state'] ? 1 : 0,
			'settled' => isset( $j['settled'] ) ? (int) $j['settled'] : 0,
			'quiet'   => isset( $j['answered_without_a_word'] ) ? (int) $j['answered_without_a_word'] : 0,
			'waits'   => isset( $j['asked_while_it_rested'] ) ? (int) $j['asked_while_it_rested'] : 0,
			'free'    => isset( $j['price']['free_cases_left'] ) ? (int) $j['price']['free_cases_left'] : 0,
			'onkey'   => isset( $j['pays']['cases_left_on_the_key'] ) ? (int) $j['pays']['cases_left_on_the_key'] : null,
			'unpaid'  => isset( $j['pays']['payment_pages_open'] ) ? (int) $j['pays']['payment_pages_open'] : 0,
			'open'    => $open,
			// Where messages for a person go, and whether that address has said yes.
			'mails'   => isset( $mail['state'] ) ? ( 'on' === $mail['state'] ? 'on' : 'waits' ) : '',
			'to'      => isset( $mail['to'] ) && is_string( $mail['to'] ) ? sanitize_text_field( $mail['to'] ) : '',
		),
		false
	);
}
add_action( 'wp_dashboard_setup', 'mlfd_widget' );
function mlfd_widget() {
	if ( mlfd_desk() && current_user_can( 'manage_options' ) ) {
		wp_add_dashboard_widget( 'mlfd_widget', esc_html( mlfd_t( 'title' ) ), 'mlfd_numbers' );
	}
}
function mlfd_numbers() {
	$d = mlfd_desk();
	$s = get_option( MLFD_STATE );
	if ( $d && is_array( $s ) ) {
		$l = array( 'settled' => 'asked', 'quiet' => 'quiet', 'waits' => 'waits', 'free' => 'left', 'onkey' => 'onkey' );
		echo '<ul>';
		foreach ( $l as $k => $w ) {
			if ( isset( $s[ $k ] ) && ( $s[ $k ] || 'settled' === $k || 'free' === $k ) ) {
				echo '<li><strong>' . esc_html( number_format_i18n( $s[ $k ] ) ) . '</strong> ' . esc_html( mlfd_t( $w ) ) . '</li>';
			}
		}
		echo '</ul>';
		if ( ! empty( $s['open'] ) ) {
			echo '<p>' . esc_html( mlfd_t( 'missing' ) ) . '</p><ul style="list-style:disc;padding-left:1.4em">';
			foreach ( $s['open'] as $q ) {
				echo '<li>' . esc_html( $q ) . '</li>';
			}
			echo '</ul>';
		}
	}
	if ( $d ) {
		echo '<p><a href="' . esc_url( mlfd_list( $d ) ) . '" target="_blank" rel="noopener noreferrer">' . esc_html( mlfd_t( 'open' ) ) . '</a></p>';
	}
}
add_action( 'admin_notices', 'mlfd_resting' );
function mlfd_resting() {
	$d = mlfd_desk();
	$s = get_option( MLFD_STATE );
	if ( ! $d || empty( $d['on'] ) || ! is_array( $s ) || empty( $s['rests'] ) || ! current_user_can( 'manage_options' ) || (int) get_user_meta( get_current_user_id(), 'mlfd_later', true ) > time() ) {
		return;
	}
	echo '<div class="notice notice-warning"><p><strong>' . esc_html( mlfd_t( 'rests' ) ) . '</strong>' . ( $s['waits'] ? ' ' . esc_html( number_format_i18n( $s['waits'] ) . ' ' . mlfd_t( 'waits' ) . '.' ) : '' ) . '</p><p><a class="button button-primary" href="' . esc_url( mlfd_list( $d ) ) . '" target="_blank" rel="noopener noreferrer">' . esc_html( mlfd_t( 'go' ) ) . '</a></p>';
	mlfd_form( 'later', mlfd_t( 'later' ), 'button button-link' );
	echo '</div>';
}

// ---- the words for the privacy policy, where WordPress collects them.
add_action( 'admin_init', 'mlfd_policy' );
function mlfd_policy() {
	if ( function_exists( 'wp_add_privacy_policy_content' ) ) {
		wp_add_privacy_policy_content( 'Front Desk by Mare Liberum', wp_kses_post( wpautop( mlfd_t( 'policy' ) ) ) );
	}
}

// ---- the page under Settings.
add_action( 'admin_menu', 'mlfd_menu' );
function mlfd_menu() {
	add_options_page( mlfd_t( 'title' ), mlfd_t( 'title' ), 'manage_options', 'mare-liberum-front-desk', 'mlfd_page' );
}
add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), 'mlfd_links' );
function mlfd_links( $links ) {
	array_unshift( $links, '<a href="' . esc_url( mlfd_here() ) . '">' . esc_html( mlfd_t( 'title' ) ) . '</a>' );
	return $links;
}
function mlfd_here( $more = array() ) {
	return add_query_arg( array_merge( array( 'page' => 'mare-liberum-front-desk' ), $more ), admin_url( 'options-general.php' ) );
}
add_action( 'admin_notices', 'mlfd_notice' );
function mlfd_notice() {
	$s = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
	if ( $s && 'plugins' === $s->id && current_user_can( 'manage_options' ) && ! mlfd_desk() ) {
		echo '<div class="notice notice-info"><p>' . esc_html( mlfd_t( 'title' ) ) . ': <a href="' . esc_url( mlfd_here() ) . '">' . esc_html( mlfd_t( 'one' ) ) . '</a></p></div>';
	}
}

/** Where the words of a visitor go: said as the desk says it, and not as it was meant. */
function mlfd_mails() {
	$s = get_option( MLFD_STATE );
	if ( ! is_array( $s ) || $s['at'] < time() - MINUTE_IN_SECONDS ) {
		mlfd_look( 5 );
		$s = get_option( MLFD_STATE );
	}
	if ( ! is_array( $s ) || ! isset( $s['mails'] ) ) {
		return;
	}
	if ( 'on' === $s['mails'] ) {
		$here = false !== strpos( $s['to'], (string) wp_parse_url( rest_url(), PHP_URL_HOST ) );
		echo '<p>' . esc_html( mlfd_t( 'mails' ) . ' ' . ( $here ? get_option( 'admin_email' ) : $s['to'] ) ) . '.</p>';
	} elseif ( mlfd_address() ) {
		echo '<p>' . esc_html( mlfd_t( 'nomail' ) ) . '</p>';
		mlfd_form( 'mail', mlfd_t( 'link' ) );
	}
}

/** A form with one button. */
function mlfd_form( $what, $label, $class = 'button', $inside = '' ) {
	echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="display:inline-block;margin:0 .5em .5em 0"><input type="hidden" name="action" value="mlfd"><input type="hidden" name="what" value="' . esc_attr( $what ) . '">';
	wp_nonce_field( 'mlfd_' . $what );
	echo $inside; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- made of constants in this file.
	echo '<button class="' . esc_attr( $class ) . '">' . esc_html( $label ) . '</button>' . ( $inside ? '</p>' : '' ) . '</form>';
}

function mlfd_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$d = mlfd_desk();
	echo '<div class="wrap"><h1>' . esc_html( mlfd_t( 'title' ) ) . '</h1>';
	$told = get_transient( 'mlfd_told_' . get_current_user_id() );
	if ( is_array( $told ) ) {
		delete_transient( 'mlfd_told_' . get_current_user_id() );
		echo '<div class="notice notice-' . ( empty( $told['ok'] ) ? 'error' : 'success' ) . '"><p>' . esc_html( $told['says'] ) . '</p></div>';
	}
	if ( ! $d ) {
		echo '<p style="font-size:1.15em;max-width:46em">' . esc_html( mlfd_t( 'lead' ) ) . '</p><p>' . esc_html( mlfd_t( 'price' ) ) . '</p>';
		mlfd_form( 'make', mlfd_t( 'make' ) . ' ' . wp_parse_url( home_url(), PHP_URL_HOST ), 'button button-primary button-hero' );
		echo '<p style="max-width:46em">' . esc_html( mlfd_t( 'sends' ) ) . ' <a href="' . esc_url( MLFD_SEA . '/terms' ) . '" target="_blank" rel="noopener">' . esc_html( mlfd_t( 'terms' ) ) . '</a> · <a href="' . esc_url( MLFD_SEA . '/privacy' ) . '" target="_blank" rel="noopener">' . esc_html( mlfd_t( 'privacy' ) ) . '</a></p><hr>';
		mlfd_form( 'take', mlfd_t( 'take' ), 'button', '<p><label for="mlfd-list">' . esc_html( mlfd_t( 'have' ) ) . '</label><br><input id="mlfd-list" name="list" type="url" class="regular-text" autocomplete="off" required placeholder="' . esc_attr( MLFD_SEA . '/frontdesk/fd_…?t=…' ) . '"> ' );
	} else {
		echo '<p style="font-size:1.15em"><strong>' . esc_html( mlfd_t( empty( $d['on'] ) ? 'off' : 'on' ) ) . '</strong></p>';
		echo '<p><a class="button button-primary" href="' . esc_url( mlfd_list( $d ) ) . '" target="_blank" rel="noopener noreferrer">' . esc_html( mlfd_t( 'open' ) ) . '</a> <a class="button" href="' . esc_url( MLFD_SEA . '/frontdesk/' . $d['desk'] ) . '" target="_blank" rel="noopener">' . esc_html( mlfd_t( 'try' ) ) . '</a></p>';
		mlfd_form( empty( $d['on'] ) ? 'show' : 'hide', mlfd_t( empty( $d['on'] ) ? 'show' : 'hide' ) );
		mlfd_form( 'read', mlfd_t( 'again' ) );
		echo '<p>' . esc_html( mlfd_t( 'fresh' ) ) . '</p>';
		mlfd_mails();
		echo '<p>' . esc_html( mlfd_t( 'words' ) ) . '</p>';
		$link = home_url( '/' ) . ( 0 === strpos( get_locale(), 'de' ) ? '#frage-mail' : '#ask-mail' );
		echo '<h2>' . esc_html( mlfd_t( 'every' ) ) . '</h2><p>' . esc_html( mlfd_t( 'mailto' ) ) . ' <code>' . esc_html( $link ) . '</code></p><p>' . esc_html( mlfd_t( 'more' ) ) . '</p><p>' . esc_html( mlfd_t( 'code' ) ) . '</p>';
		if ( class_exists( 'WooCommerce' ) ) {
			mlfd_form( empty( $d['product'] ) ? 'boxon' : 'boxoff', mlfd_t( empty( $d['product'] ) ? 'boxon' : 'boxoff' ) );
		}
		mlfd_numbers();
		echo '<hr>';
		$s = get_option( MLFD_STATE );
		if ( ! empty( $s['onkey'] ) ) {
			echo '<p>' . esc_html( sprintf( mlfd_t( 'lies' ), number_format_i18n( $s['onkey'] ) ) ) . '</p>';
		}
		if ( ! empty( $s['unpaid'] ) ) {
			echo '<p>' . esc_html( mlfd_t( 'unpaid' ) ) . '</p>';
		}
		mlfd_form( 'end', mlfd_t( empty( $s['onkey'] ) && empty( $s['unpaid'] ) ? 'end' : 'anyway' ), 'button button-link-delete' );
	}
	echo '</div>';
}

// ---- what the buttons do.
add_action( 'admin_post_mlfd', 'mlfd_do' );
function mlfd_do() {
	$what = isset( $_POST['what'] ) ? sanitize_key( wp_unslash( $_POST['what'] ) ) : '';
	if ( ! current_user_can( 'manage_options' ) || ! in_array( $what, array( 'make', 'take', 'show', 'hide', 'boxon', 'boxoff', 'read', 'mail', 'later', 'end' ), true ) ) {
		wp_die( esc_html__( 'Sorry, you are not allowed to do that.' ), 403 ); // phpcs:ignore WordPress.WP.I18n.MissingArgDomain -- the words of WordPress itself.
	}
	check_admin_referer( 'mlfd_' . $what );
	$d    = mlfd_desk();
	$tell = array( 'ok' => true, 'says' => mlfd_t( 'saved' ) );
	if ( 'make' === $what && ! $d ) {
		$name = wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES );
		$body = array( 'site' => home_url( '/' ), 'name' => $name ? $name : wp_parse_url( home_url(), PHP_URL_HOST ), 'from' => 'wordpress' );
		$r    = mlfd_call( '/frontdesk', $body );
		$got  = ! is_wp_error( $r ) && 201 === $r[0] && isset( $r[1]['yours'] ) ? mlfd_from_list( $r[1]['yours'] ) : null;
		if ( $got ) {
			update_option( MLFD_OPTION, array_merge( $got, array( 'on' => 1 ) ), false );
			mlfd_connect( array() );
			$tell['says'] = mlfd_t( 'made' );
		} else {
			$tell = array( 'ok' => false, 'says' => mlfd_t( 'sorry' ) . ' ' . mlfd_why( $r ) );
		}
	} elseif ( 'take' === $what && ! $d ) {
		$got = mlfd_from_list( isset( $_POST['list'] ) ? sanitize_text_field( wp_unslash( $_POST['list'] ) ) : '' );
		$r   = $got ? mlfd_call( '/frontdesk/' . $got['desk'] . '/cases?t=' . rawurlencode( $got['token'] ) ) : null;
		if ( $got && ! is_wp_error( $r ) && 200 === $r[0] ) {
			update_option( MLFD_OPTION, array_merge( $got, array( 'on' => 1 ) ), false );
			mlfd_connect( $r[1] );
		} else {
			$tell = array( 'ok' => false, 'says' => mlfd_t( 'sorry' ) . ' ' . ( $got ? mlfd_why( $r ) : mlfd_t( 'nolist' ) . ' ' . MLFD_SEA . '/frontdesk/fd_' ) );
		}
	} elseif ( $d && ( 'show' === $what || 'hide' === $what ) ) {
		$d['on'] = 'show' === $what ? 1 : 0;
		update_option( MLFD_OPTION, $d, false );
	} elseif ( $d && ( 'boxon' === $what || 'boxoff' === $what ) ) {
		$d['product'] = 'boxon' === $what ? 1 : 0;
		update_option( MLFD_OPTION, $d, false );
	} elseif ( $d && 'mail' === $what ) {
		mlfd_connect( array() );
	} elseif ( 'later' === $what ) {
		update_user_meta( get_current_user_id(), 'mlfd_later', time() + WEEK_IN_SECONDS );
	} elseif ( $d && 'read' === $what ) {
		$r    = mlfd_read_again();
		$tell = ! is_wp_error( $r ) && 200 === $r[0] ? array( 'ok' => true, 'says' => mlfd_t( 'read' ) ) : array( 'ok' => false, 'says' => mlfd_t( 'sorry' ) . ' ' . mlfd_why( $r ) );
	} elseif ( $d && 'end' === $what ) {
		$s = get_option( MLFD_STATE );
		$r = mlfd_call( '/frontdesk/' . $d['desk'], array( 't' => $d['token'], 'end' => true, 'anyway' => ! empty( $s['onkey'] ) || ! empty( $s['unpaid'] ) ) );
		if ( ! is_wp_error( $r ) && ( 200 === $r[0] || 404 === $r[0] ) ) {
			mlfd_forget();
			$tell['says'] = mlfd_t( 'ended' );
		} else {
			$tell = array( 'ok' => false, 'says' => mlfd_t( 'sorry' ) . ' ' . mlfd_why( $r ) );
		}
	}
	set_transient( 'mlfd_told_' . get_current_user_id(), $tell, 60 );
	wp_safe_redirect( 'later' === $what && wp_get_referer() ? wp_get_referer() : mlfd_here() );
	exit;
}
/** Messages for a person come to this website, unless the desk sends them somewhere already. */
function mlfd_connect( $doc ) {
	$d = mlfd_desk();
	$u = mlfd_address();
	if ( $d && $u && ! ( isset( $doc['messages'] ) && is_array( $doc['messages'] ) ) ) {
		mlfd_call( '/frontdesk/' . $d['desk'], array( 't' => $d['token'], 'tell' => $u ) );
	}
	delete_option( MLFD_STATE );
}
/** Everything this plugin keeps here. */
function mlfd_forget() {
	foreach ( array( MLFD_OPTION, MLFD_IN, MLFD_STATE ) as $o ) {
		delete_option( $o );
	}
	foreach ( array( 'mlfd_read_again', 'mlfd_look' ) as $c ) {
		wp_clear_scheduled_hook( $c );
	}
	delete_metadata( 'user', 0, 'mlfd_later', '', true );
}
/** What the sea said when it said no. */
function mlfd_why( $r ) {
	return is_array( $r ) && ! empty( $r[1]['error']['message'] ) ? sanitize_text_field( $r[1]['error']['message'] ) : mlfd_t( 'offline' );
}

// ---- gone is gone: whoever deletes the plugin deletes the desk and what was kept of it, there and here.
register_deactivation_hook( __FILE__, 'mlfd_rest' );
function mlfd_rest() {
	wp_clear_scheduled_hook( 'mlfd_read_again' );
	wp_clear_scheduled_hook( 'mlfd_look' );
}
register_uninstall_hook( __FILE__, 'mlfd_gone' );
function mlfd_gone() {
	$d = mlfd_desk();
	if ( $d ) {
		$r = mlfd_call( '/frontdesk/' . $d['desk'], array( 't' => $d['token'], 'end' => true ) );
		// Credit that was paid is not thrown away with the plugin: the owner gets the address of his desk.
		if ( is_array( $r ) && 409 === $r[0] ) {
			wp_mail( get_option( 'admin_email' ), '[' . wp_specialchars_decode( get_option( 'blogname' ), ENT_QUOTES ) . '] ' . mlfd_t( 'title' ), mlfd_t( 'kept' ) . "\n\n" . mlfd_list( $d ) );
		}
	}
	mlfd_forget();
}
