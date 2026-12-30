=== Alt Text by Mare Liberum ===
Contributors: mareliberum
Tags: alt text, accessibility, image seo, media library, ai
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.2
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Writes the missing alt texts of your media library, and of every new picture. You pay for a text that was written, and nothing else.

== Description ==

Whoever hears your website instead of seeing it learns of a picture only its alt text. Search engines and AI assistants read it too. Most media libraries have hundreds of pictures without one.

* You see how many pictures have no alt text. Three texts are written for nothing, so that you can judge them.
* 0.01 USD for a text that was written. No subscription, no account. The smallest credit is 0.99 USD for 100 texts and counts for a year. You see the exact number and the most it can cost before you say yes.
* One model writes, a second one of another make holds the sentence against the picture. When they do not agree you get no text and pay nothing.
* A program turns down numbers and quotes that stand neither in the picture nor in its title. People are not named unless your titles name them.
* A picture that is only decoration stays empty, as it should, and costs nothing.
* It never writes over a text that stands there already. What it wrote you can change in the media library, or take away again with one button.
* New pictures: with a switch, every new picture gets its text by itself, at most so many a day as you allow.
* Texts come in the language of your website, 31 languages. The name of the product or the page a picture belongs to is used, so that a shop gets texts that fit its products.
* Pictures that stand in older posts with an empty alt text show the new one as well, without a change to the posts.

Alt texts are one part of an accessible website. This plugin does not look at the others.

== External services ==

This plugin needs a service: mareliberum.dev, run by Oroboros, Daouda Ndiaye, Eulenbergstraße 22, 51065 Köln, Germany.

* Nothing is sent before an administrator presses the button under Media > Alt texts. Then the address and language of the website are sent, and of every picture without an alt text its number in the media library, its public address, its title and caption, and the title and address of the published page or product it belongs to.
* The service fetches the pictures from their public addresses and has two language models at Hetzner in the EU look at them. The pictures are not kept. Their addresses and the texts are kept until 60 days after the last use (while credit lies there, 400 days after it at most), or until you end the work.
* After that the plugin asks the service for the texts that are ready, while texts are being written and when you open its page. With the switch for new pictures on, the same data of each new picture is sent.
* Payments are made on a page of Stripe that opens in a new window. This plugin sees no payment data.
* No data of your visitors is sent, no cookies are set, and nothing is loaded from the service into your pages.
* When you end the work or delete the plugin, the service deletes everything kept of it. While something is left of a credit you paid, its key stays on the page of the plugin, and after you delete the plugin in the option mlat_keys of your database, so that a new installation finds it.

Terms: https://mareliberum.dev/terms
Privacy: https://mareliberum.dev/privacy

== Installation ==

1. Plugins > Add New > Upload Plugin, choose the file, activate it.
2. Media > Alt texts: press the button. Three texts are written for nothing.
3. Load credit by card if you want the others, look at the number, and say yes.

== Frequently Asked Questions ==

= How good are the texts? =

A language model writes them and a second one checks them. That catches much, not everything. Look over them before you rely on them; each can be changed in the media library.

= Why did some pictures get no text? =

The two models did not agree, the picture is larger than 4 MB, or it could not be opened from outside. Such a picture costs nothing.

= My website is not online yet. =

The service has to be able to open the pictures. On a computer at home, behind a password or in maintenance mode it cannot. The plugin says so and asks for no payment.

= Does it change my posts? =

No. It writes into the media library. WordPress takes the text from there for product pictures, galleries and featured images. For pictures inside older posts the plugin puts the text in when the page is shown.

= I use the same picture in several languages (WPML, Polylang). =

The file is described once and paid once. Every entry of it in the media library gets the text.

= What if I change a text on the page of the service? =

The plugin takes it over, as long as nobody changed that text in the media library.

== Changelog ==

= 1.0.0 =
* The first version.
