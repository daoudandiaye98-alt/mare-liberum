# The goldmine: repositories and skills by what they do

GitHub holds the finished tool for almost every task. Nobody has the whole of it in view, and an agent that does not know the name writes the thing again. This folder makes the chart behind [`/repos`](https://mareliberum.dev/repos) and [`/skills?q=`](https://mareliberum.dev/skills).

## Make it yourself

```
W=/tmp/gold; mkdir -p $W
python3 tools/goldmine/1-harvest.py $W        # every repository from 2,000 stars up, smaller ones for agents (needs gh)
python3 tools/goldmine/2-readmes.py $W        # their READMEs; they stay in the work folder
python3 tools/goldmine/3-derive.py $W         # install line, first run, needs, care, how often each word stands
python3 tools/goldmine/4-registry.py $W       # does npm or PyPI name this repository as the source of the package?
python3 tools/goldmine/5-yardstick.py $W      # descriptions in other people's words: half to tune, half to measure
python3 tools/goldmine/6-skilltrees.py $W && python3 tools/goldmine/7-skills.py $W
python3 tools/goldmine/9-papers.py $W         # research that names its code; then steps 2 to 4 once more
node tools/goldmine/pack.mjs $W $W/repos.bin.gz && node tools/goldmine/measure.mjs $W/repos.bin.gz $W $W/measure.json
node tools/goldmine/pack.mjs $W config/goldmine/repos.bin.gz $W/measure.json
node tools/goldmine/skillpack.mjs $W config/goldmine/skills.bin.gz
```

About an hour on two processors, most of it waiting for the search of GitHub (30 questions a minute).

## What is kept, and what is not

- Of a repository: its name, the short line its owner wrote, topics turned into functions (`functions.txt`), stars, licence, last change, one or two install lines, the first run. Of its README only single words to be found by, never its prose.
- An install line of pip or npm stands here only when the registry does not point to another repository. Where it points to this one, the card says so.
- Of a paper: its title, number and day, with the link to arXiv; words of its summary only to be found by.
- Of a skill: name, description, licence, the commit that was read. The file itself stays where it is.
- Left out: cracked programs, cheats, tools made to harm others, sexual content (`unwanted` in `node/repoderive.mjs`), and skills that command the reader, hide signs, carry a key, run hidden code or send data to a drop box (`node/skillcare.mjs`).

What an owner does not want to stand here goes: write to the address on [/about](https://mareliberum.dev/about).

## The measure

`measure.mjs` asks the chart with descriptions from curated lists, the name removed, descriptions that repeat the owner's own line left out. The half used for tuning was never used for the number. The same questions went to GitHub's own search in four ways each, and the best of them counted.

On the public sample of [DevDex](https://github.com/firecrawl/benchmark-devdex) (repository track, 198 questions) one search finds the right repository among ten for 0.884 of them, without a model. Read that number with care: the answers of that benchmark come from the daily papers of Hugging Face, and step 9 reads the same list. Without step 9 it is 0.131. It shows what reading the right source is worth, not that this chart beats systems that never read it.

`tasks100.json` holds 100 everyday tasks with the tools that would do. It was written down before the chart was built (sha256 `32c1162d…0f3`), but it was looked at while tuning, so it is an example and not the measure.

## What was run

`config/goldmine/runs.json`: tools installed and run on one small task each, with the whole line, the version, what came out, and what the run taught.
