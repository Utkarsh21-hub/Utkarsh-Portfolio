import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FileText,
  Github,
  Linkedin,
  Mail,
  Maximize2,
  MessageSquare,
} from 'lucide-react';
import {
  PORTFOLIO_COPYRIGHT,
  getHubById,
  getNodeById,
  getParentHub,
  isSatelliteNode,
} from '../data/portfolio';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { audioEngine } from '../utils/audioEngine';
import ArchivePreview from './ArchivePreview';

function ContactIcon({ id }) {
  if (id === 'email') return <Mail className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />;
  if (id === 'github') return <Github className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />;
  if (id === 'linkedin') return <Linkedin className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />;
  return <FileText className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />;
}

export default function DetailDrawer() {
  const activeNodeId = usePortfolioStore((s) => s.activeNodeId);
  const aiLoading = usePortfolioStore((s) => s.aiLoading);
  const selectNode = usePortfolioStore((s) => s.selectNode);
  const askAIAboutNode = usePortfolioStore((s) => s.askAIAboutNode);
  const openLightbox = usePortfolioStore((s) => s.openLightbox);

  const node = getNodeById(activeNodeId);
  const isChild = isSatelliteNode(node);
  const parentHub = isChild ? getParentHub(node.id) : null;
  const isOpen = Boolean(node);

  const handleAskAboutNode = () => {
    if (!node || aiLoading) return;
    audioEngine.playChime(698.46, 0.055);
    void askAIAboutNode(node.id);
  };

  const handleFlyTo = (targetId) => {
    audioEngine.playChime(784, 0.055);
    selectNode(targetId);
  };

  const handleOpenArchiveCard = (itemId) => {
    audioEngine.playChime(784, 0.055);
    openLightbox(itemId);
  };

  const skillsHub = getHubById('skills');
  const achievementsHub = getHubById('achievements');
  const galleryHub = getHubById('gallery');

  const isProjectsHub = node?.kind === 'projects';
  const isProjectItem = node?.kind === 'project-item';
  const isSkillsView = node?.kind === 'skills' || node?.kind === 'skill-group';
  const isAchievementsView = node?.kind === 'achievements' || node?.kind === 'achievement-item';
  const isGalleryView = node?.kind === 'gallery' || node?.kind === 'gallery-item';
  const isContactView = node?.kind === 'contact';
  const isCenterView = node?.kind === 'center';

  return (
    <aside
      aria-label={node ? `${node.label} details` : 'Portfolio details'}
      aria-hidden={!isOpen}
      data-testid="detail-drawer"
      className={`fixed top-0 right-0 bottom-0 z-20 w-full md:w-[44vw] lg:w-[42vw] md:max-w-[640px] transition-all duration-500 ease-out ${
        isOpen
          ? 'translate-x-0 opacity-100 pointer-events-auto'
          : 'translate-x-8 opacity-0 pointer-events-none'
      }`}
      style={{
        background:
          'linear-gradient(to right, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.86) 16%, rgba(0, 0, 0, 0.96) 34%, #000000 100%)',
      }}
    >
      {node && (
        <div className="h-full overflow-y-auto constellation-scroll px-7 sm:px-10 md:pl-16 md:pr-12 pt-24 pb-28 flex flex-col justify-start">
          {/* Parent breadcrumb when viewing a child satellite node */}
          {parentHub && (
            <button
              type="button"
              onClick={() => handleFlyTo(parentHub.id)}
              className="self-start inline-flex items-center gap-1.5 text-[12px] font-medium text-blue-400 hover:text-blue-300 transition-colors mb-4 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{parentHub.label}</span>
            </button>
          )}

          {/* Optional badge lead-in for project satellites */}
          {isProjectItem && node.badge && (
            <div className="text-[12px] font-medium text-blue-400 mb-2">{node.badge}</div>
          )}

          {/* Primary Title */}
          <h1
            className="text-3xl sm:text-[38px] font-semibold tracking-tight text-white leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            {isGalleryView && isChild && node.title ? node.title : node.label}
          </h1>

          {/* Concise Subtitle */}
          {node.subtitle && !isProjectItem && (
            <p className="mt-3.5 text-[15px] sm:text-[16px] leading-relaxed text-slate-300 max-w-xl">
              {node.subtitle}
            </p>
          )}

          {/* Optional Bold Stat Block */}
          {node.stat && (
            <div className="mt-6 pt-5 border-t border-white/10">
              <div className="text-2xl sm:text-3xl font-semibold tracking-tight text-white font-mono-data">
                {node.stat.value}
              </div>
              <div className="mt-1 text-[13px] text-slate-400">{node.stat.label}</div>
            </div>
          )}

          {/* Electric-Blue Primary Action Pill */}
          <div className="mt-6">
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleAskAboutNode}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:opacity-65 text-white px-5 py-2.5 text-[13px] font-medium transition-colors cursor-pointer shadow-[0_0_24px_rgba(59,130,246,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isCenterView ? "Ask Utkarsh's AI about him" : "Ask Utkarsh's AI about this"}
              </span>
            </button>
          </div>

          {/* Rich Description (for Project item, Skills hub, Achievements, Contact) */}
          {!isGalleryView && !isCenterView && (
            <p className="mt-6 text-[15px] leading-[1.7] text-slate-400 max-w-xl">
              {isProjectItem ? node.summary || node.description : node.description}
            </p>
          )}

          {/* ------------------------------------------------------------
              SPECIALIZED VIEW 1: CENTER HUB
             ------------------------------------------------------------ */}
          {isCenterView && node.description && (
            <section className="mt-8 pt-6 border-t border-white/10">
              <h2 className="text-[12px] font-medium text-slate-400 mb-3">About</h2>
              <div className="space-y-4 max-w-xl">
                {node.description.split('\n\n').map((paragraph, idx) => (
                  <p key={idx} className="text-[15px] leading-[1.7] text-slate-400">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          )}

          {isCenterView && node.featuredLinks?.length > 0 && (
            <div className="mt-8 pt-6 border-t border-white/10">
              <h2 className="text-[12px] font-medium text-slate-400 mb-3">Constellation hubs</h2>
              <div className="divide-y divide-white/[0.07]">
                {node.featuredLinks.map((item) => (
                  <button
                    key={item.targetId}
                    type="button"
                    onClick={() => handleFlyTo(item.targetId)}
                    className="group w-full py-3.5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded"
                  >
                    <div>
                      <div className="text-[14px] font-medium text-white group-hover:text-blue-300 transition-colors">
                        {item.title}
                      </div>
                      <div className="text-[12px] text-slate-400 mt-0.5">{item.note}</div>
                    </div>
                    <ArrowRight
                      className="w-4 h-4 text-slate-500 group-hover:text-blue-400 group-hover:translate-x-1 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------
              SPECIALIZED VIEW 2: PROJECTS HUB (Editorial Case Cards)
             ------------------------------------------------------------ */}
          {isProjectsHub && node.children?.length > 0 && (
            <div className="mt-8 pt-6 border-t border-white/10 space-y-4">
              <h2 className="text-[12px] font-medium text-slate-400">
                Case studies ({node.children.length})
              </h2>
              <div className="space-y-3.5">
                {node.children.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => handleFlyTo(project.id)}
                    className="group w-full text-left rounded-xl bg-white/[0.025] hover:bg-white/[0.05] border border-white/[0.08] hover:border-blue-500/40 p-4 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-[11px] font-medium text-blue-400">{project.badge}</div>
                      <ArrowRight
                        className="w-4 h-4 text-slate-500 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-1 text-[16px] font-semibold text-white group-hover:text-blue-200 transition-colors">
                      {project.label}
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">
                      {project.summary}
                    </p>
                    {project.stack?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {project.stack.map((tech) => (
                          <span
                            key={tech}
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.04] border border-white/10 text-slate-300"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                    {project.tag && (
                      <div className="mt-2.5 text-[11px] font-mono-data text-slate-500">
                        {project.tag}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Focused Project Satellite View */}
          {isProjectItem && (
            <div className="mt-6 space-y-6">
              {node.stack?.length > 0 && (
                <div>
                  <h2 className="text-[12px] font-medium text-slate-400 mb-2.5">Stack</h2>
                  <div className="flex flex-wrap gap-2">
                    {node.stack.map((tech) => (
                      <span
                        key={tech}
                        className="px-3 py-1 rounded-full text-[12px] font-medium bg-blue-500/12 border border-blue-400/30 text-blue-200"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {node.tag && (
                <div className="text-[12px] font-mono-data text-slate-400">
                  Domain · {node.tag}
                </div>
              )}

              {node.links && (
                <div className="pt-5 border-t border-white/10 flex flex-wrap gap-3">
                  <a
                    href={node.links.live}
                    target={node.links.live.startsWith('http') ? '_blank' : undefined}
                    rel={node.links.live.startsWith('http') ? 'noopener noreferrer' : undefined}
                    onClick={(e) => {
                      if (node.links.live === '#') e.preventDefault();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-4 py-2 text-[12px] font-medium text-white transition-colors"
                  >
                    <span>Live Preview</span>
                    <ExternalLink className="w-3.5 h-3.5 text-blue-400" aria-hidden="true" />
                  </a>
                  <a
                    href={node.links.github}
                    target={node.links.github.startsWith('http') ? '_blank' : undefined}
                    rel={node.links.github.startsWith('http') ? 'noopener noreferrer' : undefined}
                    onClick={(e) => {
                      if (node.links.github === '#') e.preventDefault();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-4 py-2 text-[12px] font-medium text-white transition-colors"
                  >
                    <Github className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                    <span>Source Code</span>
                  </a>
                </div>
              )}
            </div>
          )}

          {/* ------------------------------------------------------------
              SPECIALIZED VIEW 3: SKILLS & TOOLING (4-Group Editorial Layout)
             ------------------------------------------------------------ */}
          {isSkillsView && skillsHub && (
            <div className="mt-8 pt-6 border-t border-white/10 space-y-5">
              {skillsHub.children.map((group) => {
                const isGroupSelected = node.id === group.id;
                return (
                  <div
                    key={group.id}
                    className={`rounded-xl p-4 border transition-all duration-200 ${
                      isGroupSelected
                        ? 'bg-blue-500/[0.08] border-blue-500/45 shadow-[0_0_24px_rgba(59,130,246,0.12)]'
                        : 'bg-white/[0.02] border-white/[0.08] hover:border-white/18'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleFlyTo(group.id)}
                      className="w-full flex items-center justify-between gap-3 text-left cursor-pointer group"
                    >
                      <h2
                        className={`text-[14px] font-semibold tracking-tight transition-colors ${
                          isGroupSelected
                            ? 'text-blue-300'
                            : 'text-white group-hover:text-blue-300'
                        }`}
                      >
                        {group.label}
                      </h2>
                      <ArrowRight
                        className={`w-3.5 h-3.5 transition-all ${
                          isGroupSelected
                            ? 'text-blue-400'
                            : 'text-slate-500 group-hover:text-blue-400 group-hover:translate-x-0.5'
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {group.skills?.map((skill) => (
                        <span
                          key={skill}
                          className={`px-2.5 py-1 rounded-full text-[12px] font-medium border transition-colors ${
                            isGroupSelected
                              ? 'bg-blue-500/15 border-blue-400/40 text-blue-100'
                              : 'bg-white/[0.04] border-white/10 text-slate-300'
                          }`}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ------------------------------------------------------------
              SPECIALIZED VIEW 4: ACHIEVEMENTS (Vertical Timeline + Glowing Blue Dots)
             ------------------------------------------------------------ */}
          {isAchievementsView && achievementsHub && (
            <div className="mt-8 pt-6 border-t border-white/10">
              <h2 className="text-[12px] font-medium text-slate-400 mb-5">
                Milestones ({achievementsHub.children.length})
              </h2>
              <ol className="relative border-l border-white/12 ml-2 space-y-5">
                {achievementsHub.children.map((ach) => {
                  const isItemSelected = node.id === ach.id;
                  return (
                    <li key={ach.id} className="pl-6 relative">
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[5.5px] top-1.5 w-2.5 h-2.5 rounded-full transition-all ${
                          isItemSelected
                            ? 'bg-blue-400 shadow-[0_0_12px_rgba(96,165,250,1)] scale-125'
                            : 'bg-blue-500 shadow-[0_0_9px_rgba(59,130,246,0.85)]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => handleFlyTo(ach.id)}
                        className={`group w-full text-left rounded-lg p-2.5 -ml-2.5 transition-colors cursor-pointer ${
                          isItemSelected
                            ? 'bg-blue-500/10'
                            : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div
                              className={`text-[15px] font-semibold tracking-tight ${
                                isItemSelected
                                  ? 'text-blue-300'
                                  : 'text-white group-hover:text-blue-200'
                              }`}
                            >
                              {ach.rank}
                            </div>
                            <p className="mt-0.5 text-[13px] leading-relaxed text-slate-400">
                              {ach.detail}
                            </p>
                          </div>
                          <ArrowRight
                            className="w-3.5 h-3.5 text-slate-600 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all shrink-0 mt-1"
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* ------------------------------------------------------------
              SPECIALIZED VIEW 5: VISUAL ARCHIVE (2-Column Grid + Lightbox Trigger)
             ------------------------------------------------------------ */}
          {isGalleryView && galleryHub && (
            <div className="mt-6 space-y-6">
              {/* If viewing a focused gallery satellite, show large clickable preview first */}
              {isChild && (
                <div className="rounded-xl overflow-hidden bg-[#070a12] border border-blue-500/35">
                  <button
                    type="button"
                    onClick={() => handleOpenArchiveCard(node.id)}
                    className="group relative block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                    aria-label={`Open ${node.title || node.label} in full-screen lightbox`}
                  >
                    <ArchivePreview item={node} />
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/80 border border-white/15 px-2.5 py-1 text-[11px] font-medium text-slate-200 group-hover:border-blue-400/60 group-hover:text-white transition-colors">
                      <Maximize2 className="w-3 h-3 text-blue-400" aria-hidden="true" />
                      <span>Inspect</span>
                    </span>
                  </button>
                  <div className="p-4">
                    <div className="text-[11px] font-mono-data text-blue-400">{node.category}</div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-slate-300">
                      {node.caption}
                    </p>
                  </div>
                </div>
              )}

              {!isChild && (
                <p className="text-[14px] leading-relaxed text-slate-400 max-w-xl">
                  {node.description}
                </p>
              )}

              <div className="pt-5 border-t border-white/10">
                <h2 className="text-[12px] font-medium text-slate-400 mb-3.5">
                  Curated artifacts ({galleryHub.children.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {galleryHub.children.map((artifact) => {
                    const isCurrentArtifact = node.id === artifact.id;
                    return (
                      <div
                        key={artifact.id}
                        className={`group rounded-xl overflow-hidden bg-[#070a12] border transition-all duration-200 hover:-translate-y-0.5 ${
                          isCurrentArtifact
                            ? 'border-blue-500/55 shadow-[0_0_20px_rgba(59,130,246,0.2)]'
                            : 'border-white/[0.09] hover:border-blue-500/45'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenArchiveCard(artifact.id)}
                          className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400"
                          aria-label={`Open ${artifact.title || artifact.label} in lightbox`}
                        >
                          <ArchivePreview item={artifact} />
                          <div className="p-3.5">
                            <div className="text-[10px] font-mono-data text-blue-400">
                              {artifact.category}
                            </div>
                            <div className="mt-1 text-[13px] font-semibold text-white group-hover:text-blue-200 transition-colors leading-snug">
                              {artifact.title}
                            </div>
                            <p className="mt-1 text-[12px] leading-relaxed text-slate-400 line-clamp-2">
                              {artifact.caption}
                            </p>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------
              SPECIALIZED VIEW 6: CONTACT HUB + COPYRIGHT FOOTER
             ------------------------------------------------------------ */}
          {isContactView && node.contactChannels?.length > 0 && (
            <div className="mt-8 pt-6 border-t border-white/10 flex-1 flex flex-col justify-between">
              <div>
                <h2 className="text-[12px] font-medium text-slate-400 mb-3">Direct channels</h2>
                <div className="space-y-2.5">
                  {node.contactChannels.map((channel) => {
                    const isPlaceholder = channel.href.startsWith('[');
                    const isExternal = channel.href.startsWith('http');
                    return (
                      <a
                        key={channel.id}
                        href={isPlaceholder ? '#resume' : channel.href}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                        onClick={(e) => {
                          if (isPlaceholder) e.preventDefault();
                        }}
                        className="group flex items-center justify-between gap-4 rounded-xl bg-white/[0.025] hover:bg-white/[0.055] border border-white/[0.08] hover:border-blue-500/40 px-4 py-3.5 transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ContactIcon id={channel.id} />
                          <div className="min-w-0">
                            <div className="text-[14px] font-medium text-white group-hover:text-blue-200 transition-colors">
                              {channel.label}
                            </div>
                            <div className="text-[12px] text-slate-400 font-mono-data truncate mt-0.5">
                              {channel.handle}
                            </div>
                          </div>
                        </div>
                        <ExternalLink
                          className="w-4 h-4 text-slate-500 group-hover:text-blue-400 transition-colors shrink-0"
                          aria-hidden="true"
                        />
                      </a>
                    );
                  })}
                </div>
              </div>

              <footer className="mt-10 pt-5 border-t border-white/[0.07] text-[12px] text-slate-500">
                {PORTFOLIO_COPYRIGHT}
              </footer>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
