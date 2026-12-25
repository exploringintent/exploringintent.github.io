---
layout: post
title:  There is no reason for being bland
author: Janis Bruzans
tags: [writing, storytelling, ai, jekyll]
custom_css: [/assets/posts/no-reason-for-being-bland/winter.css]
custom_js: [/assets/posts/no-reason-for-being-bland/winter.js]
---

With all the advancements the stories that I write I still type by hand (though one day I may try dictating as an alternative mode of capture). With the dawn of AI creative writing is the first thing that people seem to throw away. This art of putting their thoughts in carefully measured words as flawed and unique as they themselves. This surrender is kind of missing the whole point of our need to tell stories. 

And some stories are more than just words on a screen - they are a much richer experience that interacts with the reader. It's not a new concept though best known for journalism -especially with investigative journalism using it for bigger impact ([How we built White Lies \| NPR Visuals + Editorial Graphics](https://blog.apps.npr.org/2019/05/17/white-lies.html) and [ProPublica brings levee and flooding to life with interactive storytelling - FIPP](https://www.fipp.com/news/propublica-levee-story-brings-flooding-life/)). And here is where I see that coding agents can be a useful tool - turning the enhancements surrounding the story into something that's within reach also for more casual topics. This gives one more reason for hosting your own stories to tell them in the way you intend them to be, avoiding being squeezed into character limits and marketing campaigns that disrupt the narrative inside of platforms. 

So many possibilities - data visualization, extra research, showcasing different media, interactive elements, visuals - just need to remember to bring own judgement to not lose the story in the presentation. 

Technically it doesn't need to complicate the setup - statically hosted sites can still have scripted content. In my case as I use Jekyll the article is still written in markdown that will be transformed in plain html on publishing. But because it's html it already has all the tools for interactivity (from JavaScript and CSS). And because it's just client side - I don't have to worry that my little experiment needs to be patched asap as long as I don't carelessly introduce third party dependencies - something that would worry me a lot if I was on any self-hosted blog platform that does runtime processing due to sheer amount of security and upkeep work required with vulnerability patching. 

For the time being what I'm describing here (customization for individual articles) is a concept that brings associations to "old internet blogs" ([xkcd: Internet Friends](https://xkcd.com/3338/)) minus the friends part (there has to be a more human approach to "social" than reels and likes). Let's see how easy it works with Jekyll or does it start to be hard to manage or do I need to migrate to Astro as it's concept of ["islands"](https://docs.astro.build/en/concepts/islands) may be a better fit, however that's something that requires more attention than I'm willing to spend during holiday season. 

