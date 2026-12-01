"use client";
import React, { useEffect, useState } from "react";
import Repo from "../components/Repo";
import Link from "next/link";
import Project from "./projects";
import { getLocale } from "../../config/locale";
import { fetchGitHubData } from "../services/fetchGitHubData";

function sortRepos(repos) {
  return [...repos].sort((a, b) => Number(b.pinned) - Number(a.pinned));
}

export default function Page() {
  const { portfolio, site } = getLocale();
  const projects = portfolio.projects;
  const selectedRepos = portfolio.repos;

  const [repositories, setRepositories] = useState([]);
  const [projectsWithMeta, setProjectsWithMeta] = useState(projects);
  const [isLoadingGithub, setIsLoadingGithub] = useState(true);
  const [isErrorGithub, setIsErrorGithub] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoadingGithub(true);
        setIsErrorGithub(null);

        const githubFetch = await fetchGitHubData(
          `https://api.github.com/users/${site.githubUsername}/repos?per_page=100&sort=updated`
        );

        setProjectsWithMeta(
          projects.map((project) => {
            if (!project.github) return project;

            const matchedRepo = githubFetch.find(
              (repo) =>
                repo.html_url.toLowerCase() === project.github.toLowerCase()
            );

            return {
              ...project,
              updatedAt: matchedRepo?.pushed_at ?? matchedRepo?.updated_at ?? null,
            };
          })
        );

        const githubRepos = sortRepos(
          githubFetch
            .map((repo) => {
              const selectedRepo = selectedRepos.find(
                (selected) =>
                  selected.url.toLowerCase() === repo.html_url.toLowerCase()
              );
              if (!selectedRepo) return null;

              return {
                name: selectedRepo.name,
                url: repo.html_url,
                pinned: selectedRepo.pinned,
                customDescription: selectedRepo.description,
                language: repo.language,
                description: repo.description,
                topics: repo.topics ?? [],
                createdAt: repo.created_at ?? null,
              };
            })
            .filter(Boolean)
        );

        setRepositories(githubRepos);
      } catch (error) {
        setIsErrorGithub({
          error: true,
          message: error,
        });
      } finally {
        setIsLoadingGithub(false);
      }
    };

    fetchData();
    // projects/selectedRepos come from static locale config and are stable across renders
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site.githubUsername]);

  if (isLoadingGithub) {
    return <div className="container">{portfolio.loading}</div>;
  }

  return (
    <div className="container">
      <h1>{portfolio.heading}</h1>
      <div>
        <p>{portfolio.intro}</p>

        <div>
          {projectsWithMeta.map((project, index) => (
            <Project project={project} key={index} />
          ))}
        </div>

        <p>
          {portfolio.githubPrompt}{" "}
          <Link href={`https://github.com/${site.githubUsername}`} target="_blank">
            {portfolio.githubLinkText}
          </Link>
          .
        </p>
        <div style={{ maxWidth: "1200px", margin: "0px auto" }}>
          <div>
            {isErrorGithub ? (
              <div>
                <p>{isErrorGithub.message.message}</p>
              </div>
            ) : (
              repositories.map((repository) => (
                <Repo
                  repo={repository}
                  githubUsername={site.githubUsername}
                  key={repository.name}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
