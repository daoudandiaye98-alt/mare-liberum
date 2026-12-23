// Mare Liberum · words that look like somebody's own message are not looked up on a guess (since 3.256, order OMEGA II P0-E)
// An agent that sends {"prompt": …} or a list of messages has not said that these words may go out: the sea lays a goal beside open sources, whose operators
// then see it. So a guessed field is taken only when it reads like a short question anybody could ask. holdBack(text) names what stands against it, or null.
// It is a guard against carelessness, no promise that everything private is seen: names of people cannot be told from names of things by a pattern.
import { privateIn } from './stay.mjs';

export const HOLD = Object.freeze({ chars: 320 });
const OF_SOMEBODY = /(?<![\p{L}])(?:my|our|his|her|their|mein\p{L}*|unser\p{L}*|sein\p{L}*|ihr\p{L}*|mon|ma|mes|nuestr\p{L}*)\s+(?:\p{L}+\s+)?(?:patients?|clients?|customers?|wife|husband|son|daughter|child|kids?|boss|employees?|salary|diagnos[ie]s|contract|account|lawyer|doctor|biopsy|medication|therap(?:y|ist)|divorce|debts?|passport|patient\p{L}*|kund\p{L}*|mandant\p{L}*|frau|mann|sohn|tochter|kind\p{L}*|chef\p{L}*|gehalt|diagnose|vertrag|konto|anwalt|ärzt\p{L}*|arzt|scheidung|schulden|mitarbeiter\p{L}*|patiente?|cliente?)(?![\p{L}])/iu;
const BORN = /(?<![\p{L}])(?:born|date of birth|dob|geb\.|geboren|geburtsdatum|née?|naissance)[\s:,]*(?:on |am |le )?\d{1,2}[./ -]/iu, MARKED = /(?<![\p{L}])(?:confidential|internal use only|do not (?:share|distribute)|under nda|streng vertraulich|vertraulich|nur (?:für den )?intern\p{L}*|confidentiel)(?![\p{L}])/iu;
const LETTER = /^\s*(?:dear|hi|hello|hey|sehr geehrte\p{L}*|liebe\p{L}*|hallo|guten (?:tag|morgen)|bonjour|estimad\p{L}*)\s+\p{Lu}[\p{L}. -]{1,40}[,!:]/iu;
export function holdBack(text) {
  const t = String(text ?? ''); return privateIn(t) || (BORN.test(t) ? 'a date of birth' : OF_SOMEBODY.test(t) ? 'something of a person' : MARKED.test(t) ? 'words marked as confidential' : LETTER.test(t) ? 'a letter to somebody' : t.replace(/\s+/g, ' ').trim().length > HOLD.chars ? `a text of more than ${HOLD.chars} characters` : null);
}
// the answer: nothing was looked up, and how to ask. The words are not repeated
export const heldDoc = (base, g) => ({ error: { code: 'NOT_LOOKED_UP', message: `This arrived under a name that may hold a whole message (${g.as}), and it holds ${g.held}. Nothing was looked up, kept or passed on.` }, why: 'the sea lays a question beside open sources, whose operators then see it; so it only takes what an agent asks in so many words', ask: { method: 'GET', url: `${base}/brain?q=<one short question anybody may read>`, or: { method: 'POST', url: `${base}/brain`, body: { q: '<the same>' } } }, private_way: `${base}/quiet` });
