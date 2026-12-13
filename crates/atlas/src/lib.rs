//! The idea catalogue is an optional development dependency. No runtime or GPU required.
#![forbid(unsafe_code)]
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

const SOURCES: &[(&str, &str)] = include!(concat!(env!("OUT_DIR"), "/domains.rs"));

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Domain {
    pub id: String,
    pub title: String,
    pub summary: String,
    pub families: Vec<Family>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Family {
    pub id: String,
    pub title: String,
    pub summary: String,
    pub ideas: Vec<Idea>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Idea {
    pub id: String,
    pub title: String,
    pub realm: String,
    pub scale: String,
    pub timing: String,
    pub methods: Vec<String>,
    pub controls: Vec<String>,
    pub cue: String,
}

#[derive(Debug)]
pub struct Atlas {
    domains: Vec<Domain>,
}

/// A matching idea with its parent identifiers. No copies of the source text are made.
#[derive(Clone, Copy, Debug, Serialize)]
pub struct Hit<'a> {
    pub domain: &'a str,
    pub family: &'a str,
    #[serde(flatten)]
    pub idea: &'a Idea,
}

impl Hit<'_> {
    pub fn matches(&self, term: &str) -> bool {
        let i = self.idea;
        let term = term.to_ascii_lowercase();
        let contains = |s: &str| s.to_ascii_lowercase().contains(&term);
        if let Some((key, value)) = term.split_once(':') {
            return match key {
                "id" => i.id == value,
                "domain" => self.domain == value,
                "family" => self.family == value,
                "realm" => i.realm == value,
                "scale" => i.scale == value,
                "timing" => i.timing == value,
                "method" => i.methods.iter().any(|s| s == value),
                "control" => i.controls.iter().any(|s| s == value),
                _ => false,
            };
        }
        [
            self.domain,
            self.family,
            &i.title,
            &i.id,
            &i.cue,
            &i.realm,
            &i.scale,
            &i.timing,
        ]
        .into_iter()
        .any(contains)
            || i.methods.iter().chain(&i.controls).any(|s| contains(s))
    }
}

fn valid_slug(s: &str) -> bool {
    s.as_bytes().first().is_some_and(u8::is_ascii_lowercase)
        && s.split('-').all(|part| {
            !part.is_empty()
                && part
                    .bytes()
                    .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit())
        })
}

impl Atlas {
    /// Parse and validate the checkout's sorted catalogue once per application.
    pub fn embedded() -> Result<Self, String> {
        let mut domains = Vec::with_capacity(SOURCES.len());
        for &(key, source) in SOURCES {
            let d: Domain = serde_json::from_str(source).map_err(|e| format!("{key}.json: {e}"))?;
            if d.id != key {
                return Err(format!("file name and domain differ for {key}"));
            }
            domains.push(d);
        }
        Self::from_domains(domains)
    }

    /// Check keys, controlled vocabulary, textual fields and uniqueness before indexing.
    pub fn from_domains(domains: Vec<Domain>) -> Result<Self, String> {
        let spec: serde_json::Value =
            serde_json::from_str(include_str!("../../../schema/domain.schema.json")).unwrap();
        let known = |kind: &str, key: &str| {
            spec["$defs"][kind]["enum"]
                .as_array()
                .unwrap()
                .iter()
                .any(|s| s == key)
        };
        let mut keys = BTreeSet::new();
        let mut ids = BTreeSet::new();
        let mut titles = BTreeSet::new();
        let mut cues = BTreeSet::new();
        if domains.is_empty() {
            return Err("missing domains".into());
        }
        for d in &domains {
            if !valid_slug(&d.id)
                || !keys.insert(&d.id)
                || d.families.is_empty()
                || d.title.trim().is_empty()
                || d.summary.trim().is_empty()
            {
                return Err(format!("invalid or duplicate domain {}", d.id));
            }
            let mut families = BTreeSet::new();
            for f in &d.families {
                if !valid_slug(&f.id)
                    || !families.insert(&f.id)
                    || f.ideas.is_empty()
                    || f.title.trim().is_empty()
                    || f.summary.trim().is_empty()
                {
                    return Err(format!("{}: invalid family {}", d.id, f.id));
                }
                for i in &f.ideas {
                    let distinct =
                        |xs: &[String]| xs.iter().collect::<BTreeSet<_>>().len() == xs.len();
                    if !valid_slug(&i.id)
                        || !ids.insert(&i.id)
                        || !titles.insert(i.title.to_lowercase())
                        || i.title.trim().is_empty()
                        || !cues.insert(i.cue.trim())
                        || i.cue.trim().len() < 40
                        || !known("realm", &i.realm)
                        || !known("timing", &i.timing)
                        || !known("scale", &i.scale)
                        || !(1..=3).contains(&i.methods.len())
                        || !distinct(&i.methods)
                        || !i.methods.iter().all(|s| known("method", s))
                        || !(2..=4).contains(&i.controls.len())
                        || !distinct(&i.controls)
                        || !i.controls.iter().all(|s| valid_slug(s))
                    {
                        return Err(format!(
                            "{}/{}: invalid or duplicate idea {}",
                            d.id, f.id, i.id
                        ));
                    }
                }
            }
        }
        Ok(Self { domains })
    }
    pub fn domains(&self) -> &[Domain] {
        &self.domains
    }
    pub fn ideas(&self) -> impl Iterator<Item = Hit<'_>> {
        self.domains.iter().flat_map(|d| {
            d.families.iter().flat_map(move |f| {
                f.ideas.iter().map(move |i| Hit {
                    domain: &d.id,
                    family: &f.id,
                    idea: i,
                })
            })
        })
    }
    pub fn search(&self, query: &str) -> Vec<Hit<'_>> {
        let terms: Vec<_> = query.split_whitespace().collect();
        self.ideas()
            .filter(|hit| terms.iter().all(|s| hit.matches(s)))
            .collect()
    }
    /// Pair a tangible observation with an imagined rule. Neither becomes a new catalogue entry.
    pub fn pair(&self, seed: u32) -> Option<(Hit<'_>, Hit<'_>)> {
        let select = |realm: &str, n: u32, skip: Option<&str>| {
            let choices: Vec<_> = self
                .ideas()
                .filter(|h| h.idea.realm == realm && Some(h.domain) != skip)
                .collect();
            if choices.is_empty() {
                None
            } else {
                Some(choices[n as usize % choices.len()])
            }
        };
        let base = select("observed", seed, None)?;
        let twist = select(
            "imagined",
            seed.wrapping_mul(0x9e3779b9).rotate_right(13),
            Some(base.domain),
        )?;
        Some((base, twist))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn finds_specific_ideas() {
        let catalog = Atlas::embedded().unwrap();
        let row = catalog.search("ID:air-between-palms scale:body method:refraction");
        assert_eq!(row.len(), 1);
        assert_eq!(row[0].domain, "kinetics");
        assert!(catalog.search("domain:waters realm:imagined").len() >= 4);
        assert!(catalog.search("no:filter").is_empty());
        assert_eq!(catalog.search("").len(), catalog.ideas().count());
        let (a, b) = catalog.pair(912).unwrap();
        assert_ne!(a.domain, b.domain);
        assert_eq!(
            (a.idea.realm.as_str(), b.idea.realm.as_str()),
            ("observed", "imagined")
        );
    }
    #[test]
    fn rejects_ambiguous_ids_and_bad_facets() {
        let mut d = Atlas::embedded().unwrap().domains.remove(0);
        let idea = d.families[0].ideas[0].clone();
        d.families[1].ideas.push(idea);
        assert!(Atlas::from_domains(vec![d.clone()]).is_err());
        d.families[1].ideas.pop();
        d.families[0].ideas[0].methods.push("undefined".into());
        assert!(Atlas::from_domains(vec![d]).is_err());
    }
}
