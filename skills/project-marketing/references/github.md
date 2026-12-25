# Apply GitHub package settings

For a full marketing pass, update the repository description, topics and social preview after the vision and local checks are complete. For a narrower request, apply only the requested settings. A review, offline task, local-only task or request for suggestions leaves GitHub unchanged. Give the proposed values and local preview path in that case.

For a full pass, also inspect the repository homepage and follow [the site decision](showcase.md#decide-whether-to-build). A request for About, topics or a social preview alone excludes site work. Leave Pages and deployment settings unchanged unless the owner requested publication.

## Identify the target

Use the GitHub CLI directly for metadata. A missing connector operation does not block the CLI. Follow the host's command and authentication rules. Never print tokens.

1. Match the user's target against the package's repository field, the checkout remotes and the repository URL. Check the owner, host and fork relationship. Use the repository root for a workspace. A child package does not own the whole repository's description or artwork. Resolve conflicting targets or shared ownership before any write.
2. Set `repo` to the verified `OWNER/REPO`. Use the correct host for Enterprise. Use an explicit target on every command. Check authentication and read the current settings.

```sh
gh auth status --hostname github.com
gh repo view "$repo" --json nameWithOwner,url,isFork,isArchived,isPrivate,viewerPermission,viewerCanAdminister,description,repositoryTopics,usesCustomOpenGraphImage,openGraphImageUrl
```

3. Check that the signed-in account can administer the target. An archived repository, missing access or missing CLI can block a change. Use another supported, authorized route when available. Otherwise report the specific blocker and the remaining work. Keep private details out of topics. GitHub makes topic names public even on private repositories.

## Discover and rank topics

**Use all 20 slots when 20 useful topics fit.** GitHub counts existing topics toward the limit. Eight common terms can miss the searches that distinguish the package. A simple project may have fewer than 20 useful topics. Never add filler to reach a number.

1. **Start from the confirmed purpose.** Read the package vision, default branch, public interfaces, examples and existing topics. What would a developer type before learning the name? Include the main operation and each independent capability. Check whether an old use case still dominates the list after a change of focus.
2. **Build a larger candidate list.** Work through every applicable row in [keyword discovery](keywords.md). Use the current npm keywords as clues. Look for alternate names, technical terms, inputs, outputs, standards, tasks, audiences, ecosystems and verified integrations. For a broad project, collect more than 20 candidates before ranking. Avoid narrowing the list to the first screen of the README.
3. **Check GitHub's vocabulary.** Find repositories that solve the same problem and others that serve the same developers. Inspect their actual topics. Search for candidate topics separately and in useful combinations. Check the kinds of projects the results contain. Counts show adoption of a label. They cannot establish search volume. Offline, use saved comparisons and local evidence. State which checks were unavailable.
4. **Rank by intent and evidence.** Prefer a precise match to a documented capability. Then add searches that reach a different relevant audience or workflow. Keep common project categories when they help someone narrow the search. Use two spellings only when each serves a distinct search. Reject unsupported integrations, future work, sample data and generic labels that displace a useful term. A dependency alone does not establish a feature.
5. **Account for every slot.** Use lowercase letters, numbers and hyphens, at most 50 characters each. Check the meaning after normalization and remove duplicates. Preserve existing topics unless removal is in scope. Subtract their unique count from 20 and add the strongest remaining terms. Check the final set against each search family. If space remains, revisit omissions and name the reason for stopping. If existing topics crowd out better candidates, suggest replacements separately.

Use public search terms only. Set `term` and `related` to candidates and `peer` to a matching repository's `OWNER/REPO`. The search command identifies neighbors. The view command returns their topics.

```sh
gh search repos --topic "$term" --limit 10 --json fullName,description
gh search repos --topic "$term" --topic "$related" --limit 10 --json fullName,description
gh repo view "$peer" --json nameWithOwner,repositoryTopics --jq '{repo:.nameWithOwner,topics:[.repositoryTopics[]?.name]}'
```

For an audit, show the live count, missing searches and proposed additions. Leave the repository unchanged. For an update, read the current topics again before writing and recalculate available space if they changed.

## Update About and topics

Use the confirmed package purpose in the description. Name the task a developer would search for. Check the description against the manifest and README. For topic work, use the ranked set above. For a topics-only edit, omit `--description` and skip the upload.

Compare the proposed values with the current description and `repositoryTopics[].name`. Treat a null topic list as empty. Skip unchanged values. Supply one `--add-topic` per missing topic. Omit unused flags. For example, with a changed description and two new topics, use these shell variables after assigning their actual values.

```sh
gh repo edit "$repo" --description "$about" --add-topic "$first" --add-topic "$second"
gh repo view "$repo" --json nameWithOwner,description,repositoryTopics
```

Compare the returned description and topic set with the intended values. If a required hook changes the public text, report the difference. Preserve required attribution and follow the host's rules. If an edit fails, read the current state before retrying. One field can succeed when another fails. Keep visibility, default branch, features and other settings unchanged. Update the homepage only for an authorized, verified site link.

## Upload the social preview

The CLI can read preview metadata. `gh repo edit` has no image upload option. Use GitHub's signed-in web interface for this part. Never use an undocumented upload endpoint.

1. Check the [prepared image](presentation.md#visuals) against the confirmed purpose. Use a 1280 × 640 PNG under 1 MB. Respect requests to keep existing artwork. If the intended image is already live, leave it in place.
2. Open the verified repository URL. Go to **Settings → General → Social preview → Edit → Upload an image**. Select the local file and complete any save step. Confirm the repository identity again before replacing an image. If sign-in, permissions or file selection block the upload, keep the metadata changes and give the remaining step and file path. A private repository may lack the upload control.
3. Check the image in Settings and read back the metadata.

```sh
gh repo view "$repo" --json nameWithOwner,usesCustomOpenGraphImage,openGraphImageUrl
```

For a new upload, check that the custom image flag is true and the URL resolves to the intended preview. For a replacement, compare the previous URL and inspect the new image. A true flag alone can describe the old image. Report a pending refresh when the new image cannot be verified.

## Handoff

Link the repository. State which description, topics and preview you verified, which already matched and which remain pending. Report the topic count before and after the edit, out of 20. Include the verified preview URL when available. Distinguish a simulation or a local file from a live change. Report the website decision separately. Use only a verified public destination in the campaign.
