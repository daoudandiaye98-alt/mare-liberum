=== Front Desk by Mare Liberum ===
Contributors: mareliberum
Tags: chatbot, faq, customer support, ai, help desk
Requires at least: 5.8
Tested up to: 7.2
Requires PHP: 7.2
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Your website answers its visitors, out of what stands on its own pages. You pay for a question that was settled, and nothing else.

== Description ==

Visitors ask about prices, delivery, opening hours or how something works. The front desk answers at once, with what stands on your pages, and shows the place it stands at. What your pages do not say goes to you, and you see which questions those were.

* 0.49 USD for a question that was settled; the first 10 are free. No account, no subscription, no contract.
* Settled means: the visitor says it helped, or he wrote a question himself, opens the place that was named and does not ask again for ten minutes. Everything else costs nothing. A paid case that was none you give back with one click.
* Every number, every address and every quote of an answer is looked for on your pages before the visitor sees it. What does not stand there is not said.
* No cookies, nothing stored in the browser, no fonts and no pictures from elsewhere.
* It answers in the language of the question; the window speaks eleven languages, by the language of the page.
* Under the message field of your contact form a button offers to look at once whether the answer is there already: it lays the text into the window, and the visitor sends it there himself. Forms for orders, prescriptions, applications and appointments it knows by their words and leaves alone; the CSS class mare-form-no on a form takes the button off, mare-form-yes puts it there. On the page of your search visitors who found nothing can ask. Both can be switched off on the page "Questions, answers and settings".
* The window offers up to four questions your website surely answers. A question that was only pressed on is paid when the visitor says it helped, never because he opened the place.
* A link opens the desk at once: from your automatic mail reply, from WhatsApp, Instagram or Facebook, or from a QR code on paper. Ready texts come with it.
* The shortcode [mare_desk] puts a box with these questions into the middle of a page; with WooCommerce one click shows it under every product.
* When you publish or change a page, the desk reads your website again by itself.
* What a visitor writes for a person comes to you as a mail; you answer it directly. The dashboard shows what was settled and what your pages do not say.

== External services ==

This plugin needs a service: mareliberum.dev, run by Oroboros, Daouda Ndiaye, Eulenbergstraße 22, 51065 Köln, Germany.

* Nothing is sent before an administrator presses the button under Settings > Front Desk. Then the address and the name of the website are sent, and the service reads its public pages, as far as robots.txt allows.
* From then on every page loads one script from mareliberum.dev. What a visitor sends in the window goes to the service, which answers it; the button under the message field of a contact form lays the text of that field into the window, and it goes out only when he sends it there; a language model at Hetzner in the EU words the answer. Questions and answers are kept for 30 days, without an IP address. Against misuse the service counts, under a name for the network that is drawn anew every day, how often was asked, and deletes this after two days. What a visitor leaves for a person is passed on to this website, which mails it to the address of the administrator, and is not kept by the service.
* After you publish, change or take back a page the plugin asks the service to read the website again. While an administrator is logged in it asks at most once an hour how the desk is doing.
* When you remove the desk or delete the plugin, the service deletes the desk and everything kept of it.

Terms: https://mareliberum.dev/terms
Privacy: https://mareliberum.dev/privacy

== Installation ==

1. Plugins > Add New > Upload Plugin, choose the file, activate it.
2. Settings > Front Desk: press the button.
3. Press "Try it" and ask what your customers ask.

== Frequently Asked Questions ==

= What happens after the 10 free questions? =

The desk rests until you load credit on the page "Questions, answers and settings": by card, once, without an account and without a subscription. The credit then lies at the desk by itself. You also set how many cases a day you pay for at most.

= Does it make things up? =

A language model writes the answer. A program then looks for every quote, number and address of it on your pages. What it does not find is not shown; the visitor hears that the website does not say, and how you are reached.

= Do I have to change my privacy policy? =

Yes. The words for it stand under Settings > Privacy > Policy Guide.

== Changelog ==

= 1.0.0 =
* The first version.
