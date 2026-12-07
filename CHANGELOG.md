# Changelog

## [0.20.2](https://github.com/shakogegia/audioscribe/compare/0.20.1...0.20.2) (2026-12-07)

### Bug Fixes

* keep chat loader until text arrives, format answers, unclip settings cards ([#17](https://github.com/shakogegia/audioscribe/issues/17)) ([f27860c](https://github.com/shakogegia/audioscribe/commit/f27860c6876c37db7e5fbaf719e8b8f098194121))

## [0.20.1](https://github.com/shakogegia/audioscribe/compare/0.20.0...0.20.1) (2026-12-07)

### Bug Fixes

* **chat:** round playback position before querying transcript segments ([#16](https://github.com/shakogegia/audioscribe/issues/16)) ([8b026a7](https://github.com/shakogegia/audioscribe/commit/8b026a78fa4cf20ca1385d7967d68116fc1e0790))

# [0.20.0](https://github.com/shakogegia/audioscribe/compare/0.19.0...0.20.0) (2026-12-07)

### Features

* **ui:** move settings and tool pages into a settings dialog with a sidebar ([#15](https://github.com/shakogegia/audioscribe/issues/15)) ([90cbaf9](https://github.com/shakogegia/audioscribe/commit/90cbaf96dba4d66d62078314f2d8c127d927e501))

# [0.19.0](https://github.com/shakogegia/audioscribe/compare/0.18.0...0.19.0) (2026-12-07)

### Bug Fixes

* **chat:** show model errors in the chat instead of failing silently ([#14](https://github.com/shakogegia/audioscribe/issues/14)) ([7f9bffc](https://github.com/shakogegia/audioscribe/commit/7f9bffcfe9d51a8956c508d2564f0f4d8865da46))

### Features

* **chat:** fix chat context and add spoiler-safe retrieval, clickable timestamps ([#8](https://github.com/shakogegia/audioscribe/issues/8)) ([51d124a](https://github.com/shakogegia/audioscribe/commit/51d124a955bd600c185074f5ded51f8d2134ac85)), closes [#x27](https://github.com/shakogegia/audioscribe/issues/x27)

# [0.18.0](https://github.com/shakogegia/audioscribe/compare/0.17.0...0.18.0) (2026-12-07)

### Features

* **ai:** add Grok account provider that signs in with a free or SuperGrok account ([#7](https://github.com/shakogegia/audioscribe/issues/7)) ([e017159](https://github.com/shakogegia/audioscribe/commit/e017159cc5e05e7c6506349697208b16e0680246))

# [0.17.0](https://github.com/shakogegia/audioscribe/compare/0.16.0...0.17.0) (2026-12-06)

### Bug Fixes

* **ui:** restore Geist as the sans font ([#5](https://github.com/shakogegia/audioscribe/issues/5)) ([28e5ace](https://github.com/shakogegia/audioscribe/commit/28e5acee691926623f380f60729a0d26c583971a)), closes [#4](https://github.com/shakogegia/audioscribe/issues/4)

### Features

* **ai:** add Grok (xAI) provider with reasoning effort selection ([#6](https://github.com/shakogegia/audioscribe/issues/6)) ([83fa3b9](https://github.com/shakogegia/audioscribe/commit/83fa3b9f12d15f96ba568589469ccdbb746c266b))

# [0.16.0](https://github.com/shakogegia/audioscribe/compare/0.15.0...0.16.0) (2026-12-06)

### Bug Fixes

* add timeout to transcription to prevent hanging on last chunk ([dbf1cc8](https://github.com/shakogegia/audioscribe/commit/dbf1cc8314f235ee2169c785a744154fd89df927))
* **ci:** set up QEMU so the arm64 image can build ([3fb8c81](https://github.com/shakogegia/audioscribe/commit/3fb8c810001ddb61134f8eb72fd9ed810ea664c8))
* deduplicate book IDs in /processing API to prevent duplicate entries ([f199f5e](https://github.com/shakogegia/audioscribe/commit/f199f5efd99390566e335937e349b460d977493a))
* **dialog:** improve error handling and user feedback in book setup process ([abf80a6](https://github.com/shakogegia/audioscribe/commit/abf80a6cf5aaa4fb6ff79f717aa05585828d1df5))
* **shortcuts:** adjust grid layout for shortcut cards ([166c331](https://github.com/shakogegia/audioscribe/commit/166c33135f1c2289f2096f2edaee9e53c22b43e6))
* **shortcuts:** update iCloud shortcut URL for chapter summarization feature ([94712a2](https://github.com/shakogegia/audioscribe/commit/94712a223a57e7d6299b200384f42af6ad9845a3))
* **stats:** friendly duration format and font-mono for numbers ([0646b5e](https://github.com/shakogegia/audioscribe/commit/0646b5ec91f880ec5e9a277d7556d5e660e0f73f))
* **stats:** improve chart layout and visual polish ([efdb409](https://github.com/shakogegia/audioscribe/commit/efdb409790aded534177005ad194bd5d5dc4478b))
* **stats:** use Audiobookshelf duration instead of AudioChunk.duration ([7d1ef5c](https://github.com/shakogegia/audioscribe/commit/7d1ef5c3be3ce1ca570d6a742dcd386f91653559))
* **stats:** widen activity chart tooltip to prevent label/value overlap ([3016aae](https://github.com/shakogegia/audioscribe/commit/3016aae4e51f4dbac2b4330ae016bbd0bf9aca62))
* **stats:** wrap charts in Card components, fix type errors ([c7fc8e2](https://github.com/shakogegia/audioscribe/commit/c7fc8e2d064313f9518c1f0de8e35ea502045b3b))
* update book link behavior in home component ([8e8cc21](https://github.com/shakogegia/audioscribe/commit/8e8cc211b7b1cc0668b70c1fb525debaaba9d08c))
* use Prisma distinct instead of JS Set for deduplication ([bf10f16](https://github.com/shakogegia/audioscribe/commit/bf10f16048499d9e701d064672646414a7455ae7))
* **workflow:** update Dockerfile path in docker-release workflow ([c99f49d](https://github.com/shakogegia/audioscribe/commit/c99f49d33597cdff0e65f006a5ff35514ba07cdc))

### Features

* add getTranscriptionStats server action for analytics page ([b6fa5a6](https://github.com/shakogegia/audioscribe/commit/b6fa5a63e4d525fc4bb923c0bee62dfe1e84555a))
* add viewport settings to layout and restructure metadata ([79a22c6](https://github.com/shakogegia/audioscribe/commit/79a22c6b3ee2f7105c3c2007fad4ae349d5a8791))
* **docker:** add prompts directory to Dockerfile for runtime source files ([dd68c81](https://github.com/shakogegia/audioscribe/commit/dd68c81406cc0e812bedcc2ac2265fe03f2a10e3))
* enhance progress component with indeterminate state animation ([69ede42](https://github.com/shakogegia/audioscribe/commit/69ede42eb6a44c2e154a85b23ec3c491fedb3080))
* include book cover image in Pushover notifications ([068aae2](https://github.com/shakogegia/audioscribe/commit/068aae2ee266edc4a01763a172a7f3592ec52c11))
* **processing:** add queued state handling in processing info ([9b92e98](https://github.com/shakogegia/audioscribe/commit/9b92e9818087c184ec23ba98c7e7c70aecaa1249))
* **processing:** enhance processing state management and UI updates ([7b845ec](https://github.com/shakogegia/audioscribe/commit/7b845ec32bf040990965b5c60ad448c8f0714ba9))
* **stats:** add all chart components ([22ede79](https://github.com/shakogegia/audioscribe/commit/22ede7930bdcfca68f807578a811960d2e7b1ee1))
* **stats:** add getTranscriptionStats server action ([4e3aa3f](https://github.com/shakogegia/audioscribe/commit/4e3aa3f9ab2145f1a8bc6b87cfcd64e197112129))
* **stats:** add Stats link to navigation menu ([e214af4](https://github.com/shakogegia/audioscribe/commit/e214af4e4d1d3a28d48e4f7ea1515a3365e82892))
* **stats:** add stats page with all chart components ([6871353](https://github.com/shakogegia/audioscribe/commit/6871353aa78b3da72d22205583a075c4eac2db10))
* **stats:** enhance transcription statistics with new benchmarks and model estimates ([207eb6a](https://github.com/shakogegia/audioscribe/commit/207eb6a348745dd554aeec39fa294e20e7540684))
* **stats:** install shadcn chart component ([cfef39c](https://github.com/shakogegia/audioscribe/commit/cfef39c391e4c18d2c23d1d93d92fbd4063fcd5c))
* **stats:** store compute_type in transcribe job metadata ([e1e0cf8](https://github.com/shakogegia/audioscribe/commit/e1e0cf8de3273531f837ae1c2f249aff54ee83ce))
* **ui:** switch shadcn to the maia preset and install agent skills ([#4](https://github.com/shakogegia/audioscribe/issues/4)) ([49308bd](https://github.com/shakogegia/audioscribe/commit/49308bd7742757c9e37ec624e79533e299ae60dd))
* update theme color settings in layout and manifest ([1156ee6](https://github.com/shakogegia/audioscribe/commit/1156ee6c67b183b31974a37098bdcdf6d5ba93b3))
* **worker:** implement subprocess handling for transcription jobs with timeout management ([cf3c892](https://github.com/shakogegia/audioscribe/commit/cf3c892a5f85725300272d8c6aefa1dfe03163f9))

# [0.15.0](/compare/0.14.0...0.15.0) (2026-03-30)


### Bug Fixes

* use plain JS seed script for Docker production runtime c71ad8e


### Features

* add conductor bin/ scripts for workspace automation 3ad3517
* add duration formatting and total processing time to book completion notifications 3a121ef
* add experimental proxyClientMaxBodySize configuration to Next.js setup 04f47c5
* add root-level entrypoint and supervisord config cf3c5af
* add single root-level Dockerfile using pnpm bad107a
* enhance book completion notification system 53d589b

# [0.14.0](/compare/0.13.1...0.14.0) (2025-12-18)


### Bug Fixes

* ios endpoints 76f1fbe


### Features

* add chapter summary retrieval to iOS endpoint 6c22784

## [0.13.1](/compare/0.13.0...0.13.1) (2025-12-18)


### Bug Fixes

* stream tts files 42cb479

# [0.13.0](/compare/0.12.0...0.13.0) (2025-12-18)


### Features

* tts models f61cf98

# [0.12.0](/compare/0.11.0...0.12.0) (2025-12-18)


### Features

* single chapter summaries fc37595

# [0.11.0](/compare/0.10.0...0.11.0) (2025-12-18)


### Features

* pagination 7ad2434

# [0.10.0](/compare/0.9.4...0.10.0) (2025-12-18)


### Features

* chapter summaries 515d7d6

## [0.9.4](/compare/0.9.3...0.9.4) (2025-12-17)

## [0.9.3](/compare/0.9.2...0.9.3) (2025-12-17)


### Bug Fixes

* supervisor cbe2000

## [0.9.2](/compare/0.9.1...0.9.2) (2025-12-17)


### Bug Fixes

* cache 3fa0b93

## [0.9.1](/compare/0.9.0...0.9.1) (2025-12-17)


### Bug Fixes

* revalidate 97a181c
* seed 1517e02

# [0.9.0](/compare/0.8.5...0.9.0) (2025-12-15)


### Features

* add chat summary and suggestions functionality 7dead94

## [0.8.5](/compare/0.8.4...0.8.5) (2025-12-14)


### Bug Fixes

* items 32badf9
* previously on 835941d

## [0.8.4](/compare/0.8.3...0.8.4) (2025-12-14)


### Bug Fixes

* show stage errors 2f6f2d7

## [0.8.3](/compare/0.8.2...0.8.3) (2025-12-14)


### Bug Fixes

* show stage errors c1973f2

## [0.8.2](/compare/0.8.1...0.8.2) (2025-12-14)


### Bug Fixes

* show estimated a2c08f6

## [0.8.1](/compare/0.8.0...0.8.1) (2025-12-14)


### Bug Fixes

* pushover revalidate c384d7a

# [0.8.0](/compare/0.7.7...0.8.0) (2025-12-14)


### Bug Fixes

* model 9a3aa05
* persist redis 5fe988b
* remove redis from docker entrypoint ff31244


### Features

* enhance processing info component with tooltip for progress e842421

## [0.7.7](/compare/0.7.6...0.7.7) (2025-12-14)


### Bug Fixes

* build c49c959

## [0.7.6](/compare/0.7.5...0.7.6) (2025-12-14)


### Bug Fixes

* manifest 01e2a5e

## [0.7.5](/compare/0.7.4...0.7.5) (2025-12-14)


### Bug Fixes

* piper d8214ba

## [0.7.4](/compare/0.7.3...0.7.4) (2025-12-14)

## [0.7.3](/compare/0.7.2...0.7.3) (2025-12-14)


### Bug Fixes

* errors 5cea315
* pushover config ea47599

## [0.7.2](/compare/0.7.1...0.7.2) (2025-12-14)

## [0.7.1](/compare/0.7.0...0.7.1) (2025-12-14)


### Bug Fixes

* auth ee0fa72

# [0.7.0](/compare/0.6.1...0.7.0) (2025-12-14)


### Bug Fixes

* previously on b9e460a
* remove console 0745b94


### Features

* previously on 1d7c6c0

## [0.6.1](/compare/0.6.0...0.6.1) (2025-12-13)


### Bug Fixes

* db push 258e87e
* update session cookie security configuration 93a110b

# [0.6.0](/compare/0.5.2...0.6.0) (2025-12-13)


### Bug Fixes

* sign in f51c145


### Features

* add pushover notifications for Docker image build success and failure 47798ca

## [0.5.2](/compare/0.5.1...0.5.2) (2025-12-13)


### Bug Fixes

* entrypoint f8f1498

## [0.5.1](/compare/0.5.0...0.5.1) (2025-12-13)


### Bug Fixes

* import transcript job aff0e75
* remove unused code d5b7bfc

# [0.5.0](https://github.com/shakogegia/audioscribe/compare/0.4.2...0.5.0) (2025-09-14)


### Bug Fixes

* book tab icons ([98fd1ff](https://github.com/shakogegia/audioscribe/commit/98fd1ffdb9e9f44c2fc31fcd8c04cff60bd8f506))
* build errors ([8c5f7cc](https://github.com/shakogegia/audioscribe/commit/8c5f7cc4c44864508b6d95759f49165d02672729))
* captions ([0db66e1](https://github.com/shakogegia/audioscribe/commit/0db66e1eab23b2f932cbb003716926632413c681))
* command palette icons ([2937bb0](https://github.com/shakogegia/audioscribe/commit/2937bb0313c089e94d18c2017830e89d3ed05212))
* tab index for chapters ([4d1e18b](https://github.com/shakogegia/audioscribe/commit/4d1e18b87093b800365923fbd3caa11df3b65b30))
* use xenova embedder ([a6edceb](https://github.com/shakogegia/audioscribe/commit/a6edcebdbc506adc369eb188913e42a5ba24fd01))


### Features

* captions ([a956861](https://github.com/shakogegia/audioscribe/commit/a9568617461d49dce12e4c675479395878561516))
* show book hasnt been processed alert for empty books ([1eb7e81](https://github.com/shakogegia/audioscribe/commit/1eb7e815d54b0421a86884b8f3f92984051e62f8))

## [0.4.2](https://github.com/shakogegia/audioscribe/compare/0.4.1...0.4.2) (2025-09-12)


### Bug Fixes

* build ([9d51099](https://github.com/shakogegia/audioscribe/commit/9d510994f5ba3cd76b040465a5f6932db27e3e74))

## [0.4.1](https://github.com/shakogegia/audioscribe/compare/0.4.0...0.4.1) (2025-09-12)


### Bug Fixes

* entrypoint ([b0d1b05](https://github.com/shakogegia/audioscribe/commit/b0d1b054818fc47afcebb7732e8e4d0ac7cea8c0))

# [0.4.0](https://github.com/shakogegia/audioscribe/compare/0.3.0...0.4.0) (2025-09-12)


### Bug Fixes

* disable open ai for now ([e71a1a5](https://github.com/shakogegia/audioscribe/commit/e71a1a54b2524ebf3c3315e96f29742216db5563))
* fetch models ([83abc97](https://github.com/shakogegia/audioscribe/commit/83abc979c8fd84b65276d81595b285c411b3a78c))
* home suspense fallback ([81e4fd1](https://github.com/shakogegia/audioscribe/commit/81e4fd198c763302c8d66b90b107266cf43f3d40))
* show chat as first tab ([9d11424](https://github.com/shakogegia/audioscribe/commit/9d114247043e45b8033fd0c9d1f090b1ad3b8c47))
* ui elements ([8d59084](https://github.com/shakogegia/audioscribe/commit/8d59084933be65310e7605c6c61738576d32d012))


### Features

* customizable chat context ([aee90b9](https://github.com/shakogegia/audioscribe/commit/aee90b966ae5cee5dde79f4c06db8ff0a9326763))

# [0.3.0](https://github.com/shakogegia/audioscribe/compare/0.2.3...0.3.0) (2025-09-10)


### Bug Fixes

* fetching favorite book ([1a99b8d](https://github.com/shakogegia/audioscribe/commit/1a99b8d89d20e3d11d45219e0306a2eed351b4a1))


### Features

* basic ai chat ([1e0f346](https://github.com/shakogegia/audioscribe/commit/1e0f346821fbbb7d176670f331a100f316d3e051))

## [0.2.3](https://github.com/shakogegia/audioscribe/compare/0.2.2...0.2.3) (2025-09-10)


### Bug Fixes

* build errors ([5ce3404](https://github.com/shakogegia/audioscribe/commit/5ce3404c50c7946a8dcc0f6a7b2392f9e77ec997))
* remove console log ([18d94a2](https://github.com/shakogegia/audioscribe/commit/18d94a2c9232b2a0562b61e8e29b32c8cbe014ef))

## [0.2.2](https://github.com/shakogegia/audioscribe/compare/0.2.1...0.2.2) (2025-09-10)


### Bug Fixes

* full transcript ui ([318fafa](https://github.com/shakogegia/audioscribe/commit/318fafa329264249f39361a3f994a3e6f0895b7f))
* purga cache info ([533c419](https://github.com/shakogegia/audioscribe/commit/533c419e06aff3b47c645a7a16b931b1dc7fc28a))
* search page loading ([232090b](https://github.com/shakogegia/audioscribe/commit/232090bc66517a5d7b3a09725f465044b948a662))
* set player initial time from abs ([ab91503](https://github.com/shakogegia/audioscribe/commit/ab915036699df062c8b60faaf07f1e3b5a5f223b))
* transcription button ui ([2c0a148](https://github.com/shakogegia/audioscribe/commit/2c0a1481eba3a38bec8fa478a69d52446dc9c6f9))

## [0.2.1](https://github.com/shakogegia/audioscribe/compare/0.2.0...0.2.1) (2025-09-10)


### Bug Fixes

* build errors ([68d5b85](https://github.com/shakogegia/audioscribe/commit/68d5b85178443a2811f2421c9ab134b1b3aefc57))

# [0.2.0](https://github.com/shakogegia/audioscribe/compare/0.1.0...0.2.0) (2025-09-10)


### Bug Fixes

* dark theme logo ([74263b0](https://github.com/shakogegia/audioscribe/commit/74263b062ced7b7cb2284d1e930bee2c21d4f2ad))
* favicon ([e005dc8](https://github.com/shakogegia/audioscribe/commit/e005dc886c35d237f2eb513c5d98f6520fec2e81))
* hydration warning ([ff49565](https://github.com/shakogegia/audioscribe/commit/ff49565bf3d05d3cb262ecfcbf1341eade493701))
* layout padding ([2a695bc](https://github.com/shakogegia/audioscribe/commit/2a695bcac5e98802bc77e1aa4f9689c0d2eee08a))
* logo quality ([a5d5257](https://github.com/shakogegia/audioscribe/commit/a5d52578777d52452f0c8d3dcb1d92c46159873c))
* manifest favicon ([d62000b](https://github.com/shakogegia/audioscribe/commit/d62000bc1726fc820f947d52beea6a369376043b))
* pwa icons ([6ef24c3](https://github.com/shakogegia/audioscribe/commit/6ef24c38133231676db0aa5f402bb9411fcfac66))
* show concatinated transcripts ([5093682](https://github.com/shakogegia/audioscribe/commit/5093682b1d64916263d1cb739b1be02b4880b127))
* trancsript segment merge ([3521fc8](https://github.com/shakogegia/audioscribe/commit/3521fc8a4a3a50e8ca31bb035173b4ae01f857a1))


### Features

* ability to cancel job ([383b8f7](https://github.com/shakogegia/audioscribe/commit/383b8f7e370e2e3d2163fb6bd495c3eac784434e))
* export/import transcript ([efba4aa](https://github.com/shakogegia/audioscribe/commit/efba4aa78671ca77f82c8215ed067e5bd3ed059a))
* mark book as favorite ([8e8565d](https://github.com/shakogegia/audioscribe/commit/8e8565d4206bdd262f5040feae265708975e3ca3))

# [0.1.0](https://github.com/shakogegia/audioscribe/compare/0.0.13...0.1.0) (2025-09-08)


### Bug Fixes

* rerun jobs on startup ([0c72fc2](https://github.com/shakogegia/audioscribe/commit/0c72fc218f562ada95a291e262f38f2a9b12222c))


### Features

* ability to re-transcript the book ([c1c5234](https://github.com/shakogegia/audioscribe/commit/c1c523408ddeaad6ca65912a8c244bebdfc790f2))

## [0.0.13](https://github.com/shakogegia/audioscribe/compare/0.0.12...0.0.13) (2025-09-08)

## [0.0.12](https://github.com/shakogegia/audioscribe/compare/0.0.11...0.0.12) (2025-09-08)


### Bug Fixes

* ffmpeg codec ([f8b838d](https://github.com/shakogegia/audioscribe/commit/f8b838d94508febc197c17fc4db94ccb79add913))

## [0.0.11](https://github.com/shakogegia/audioscribe/compare/0.0.10...0.0.11) (2025-09-08)


### Bug Fixes

* remove makefile ([2882d2b](https://github.com/shakogegia/audioscribe/commit/2882d2b35fb946911a8ec34089b4908af8228f0f))
* remove unused files ([5e13d6b](https://github.com/shakogegia/audioscribe/commit/5e13d6b7b916363dca99e63fa596ff5cfb600149))

## [0.0.10](https://github.com/shakogegia/audioscribe/compare/0.0.6...0.0.10) (2025-09-08)


### Bug Fixes

* dockerfile ([11092dd](https://github.com/shakogegia/audioscribe/commit/11092dd362f1ed3a48d0376a905ad40b65b429e5))

## [0.0.6](https://github.com/shakogegia/audioscribe/compare/0.0.5...0.0.6) (2025-09-08)

## [0.0.5](https://github.com/shakogegia/audioscribe/compare/0.0.4...0.0.5) (2025-09-08)

### Bug fixes

- Docker user

## [0.0.4](https://github.com/shakogegia/audioscribe/compare/0.0.3...0.0.4) (2025-09-08)

### Bug fixes

- Docker folder permissions

## [0.0.3](https://github.com/shakogegia/audioscribe/compare/0.0.2...0.0.3) (2025-09-08)

## [0.0.2] - 2025-01-08

### Added

- Initial release of AudioScribe
- Audio transcription and processing capabilities
- Bookmark management system
- Search functionality
- Integration with AudioBookshelf
- Modern web interface with dark/light theme support
