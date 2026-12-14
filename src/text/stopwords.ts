/** English stopwords used both as RAKE phrase delimiters and as noise filter. */
export const STOPWORDS: ReadonlySet<string> = new Set(
  (
    "a about above after again against all also am an and any are aren't as at be because " +
    "been before being below between both but by can can't cannot could couldn't did didn't " +
    "do does doesn't doing don't down during each either else even ever every few for from " +
    "further get got gonna had hadn't has hasn't have haven't having he he'd he'll he's her " +
    "here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is " +
    "isn't it it's its itself just let let's like maybe me might more most much must mustn't " +
    "my myself no nor not now of off often oh ok okay on once one only or other ought our " +
    "ours ourselves out over own really right same shan't she she'd she'll she's should " +
    "shouldn't so some still such than that that's the their theirs them themselves then " +
    "there there's these they they'd they'll they're they've thing things this those though " +
    "through to too under until up us very was wasn't we we'd we'll we're we've well were " +
    "weren't what what's when when's where where's whether which while who who's whom why " +
    "why's will with won't would wouldn't yeah yes yet you you'd you'll you're you've your " +
    "yours yourself yourselves um uh hmm mm"
  ).split(" "),
);
