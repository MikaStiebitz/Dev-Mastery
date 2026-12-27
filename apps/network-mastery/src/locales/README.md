# Notes for the translators of Network Mastery

Computer networks from the first address to access lists, NAT and automation, in three courses. The
learner may start without any knowledge and types real commands into simulated routers, switches and
PCs. Tone: short, calm, one idea per sentence. The words of the field are in
`docs/translation-glossary/<language>.md`, section "Networking".

## What stays English

- Everything the devices read or print: commands, keywords, interface names, `show` output. In the texts
  it stands in backticks and must not change. States like FULL and err-disabled stay without backticks too.
- Names a lab checks: the VLANs `SALES` and `TECH`, pool, list and user names, passwords, addresses. The
  roles under the devices in a diagram ("Sales", "Guests", "File server") are normal words: translate them.
- Protocols and standards: IP, TCP, UDP, ARP, DNS, DHCP, NAT, PAT, ACL, OSPF, VLAN, 802.1Q.
- No vendor, product or vendor exam in any text (Cisco, IOS, Windows, CCNA …). A test looks for them.

## Words that must match

- `host.static` and `host.apply` are the radio button and the button of a PC's settings. The hints of the
  lab "host-config" quote both word for word.
- `term.key.endKey` is the name of the key ("Ctrl+Z", "Strg+Z" in German). `term.helpRouter`,
  `term.key.end` and every lesson that mentions the key write it the same way.
- `exercise.check` is the button that `drill.revealed` ("then check to go on") talks about.
- The answers of one question, the two lists of a matching task and the steps of a sorting task must stay
  different from each other. "Frame" and "packet", "port" and "interface" need two words.
- Typed answers are addresses, numbers or English keywords ("host", "PATCH"). Do not translate them where
  an explanation repeats them.

## Letters taken from the output

`show ip route` marks routes with C, L, S and O. The lesson writes **C**onnected, **L**ocal, **S**tatic,
**O** for OSPF. Keep the English words with the bold letter and add your own word in brackets if it helps.
DORA is Discover, Offer, Request, Acknowledge for the same reason.

## Markup

Only `` `code` `` and `**bold**`. `{device}`, `{ip}` and `{count}` are filled in by the app and may move.
Addresses, prefixes (/26), masks and VLAN numbers keep the digits 0-9 in Persian, counts in a sentence do not.
The app keeps technical pieces left to right by itself. An arrow between two Persian words points left (←),
because it is not mirrored.

## Short interface texts

- `kind.order`: put things in order. `kind.match`: find pairs. `match.right`: the partner, not "right".
- `match.instruction`: in Persian the two lists change sides. Say first list and second list.
- `course.review`: do the course again. `exam.result.review`: look at the answers.
- `course.status.next`: the level that comes next. `exam.next`: the button to the next question.
- `topo.state.up`, `.down`, `.blocked` follow a colon and describe a cable.
- `calc.kind`: what kind of address. `calc.class` is the old address class A to E, `{cls}` the letter.
- `lab.goalDone`, `lab.goalOpen`: read out before a goal. `share.card.here`: a marker "you are here".
- `home.practice.arm`, `.circuit`, `.pid`, `.calc`: old key names, go by the text.
- `certificate.awardedTo`, the name, `certificate.completed` and `certificate.in` are read as one sentence
  over four lines. `certificate.awardedTo` may carry the word the name needs, the name itself takes no ending.
- `share.card.certificateTitle` may be turned around ("Certified: {course}").

## What went wrong in German before

English words had slipped into drawings and code blocks and stayed English. They are texts now. Sentences
glued from two pieces ("Address now:" + address) are one text with a placeholder: put it where it belongs.
