"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { formatMyDateDetail } from "../services/services";
import TechnologyItem from "./TechnologyItem";
import ExpandableText from "./ExpandableText";
import { fetchGitHubData } from "../services/fetchGitHubData";
import { getLocale } from "../../config/locale";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBan,
  faCircleCheck,
  faCircleNotch,
  faCircleQuestion,
  faCircleXmark,
  faForward,
  faMapPin,
} from "@fortawesome/free-solid-svg-icons";
import { faGithub } from "@fortawesome/free-brands-svg-icons";

const ACTIONS_POLL_INTERVAL_MS = 5000;

function mapLatestWorkflowRun(actionsData) {
  const latestRun = actionsData?.workflow_runs?.[0];
  if (!latestRun) {
    return null;
  }

  return {
    name: latestRun.name,
    status: latestRun.status,
    conclusion: latestRun.conclusion,
    url: latestRun.html_url,
    updatedAt: latestRun.updated_at,
  };
}

function getActionStatusDisplay(run) {
  if (!run) return null;

  if (run.status !== "completed") {
    return {
      label: "Running",
      icon: faCircleNotch,
      spin: true,
      className: "text-warning",
    };
  }

  switch (run.conclusion) {
    case "success":
      return {
        label: "Passing",
        icon: faCircleCheck,
        className: "text-success",
      };
    case "failure":
    case "timed_out":
      return {
        label: "Failing",
        icon: faCircleXmark,
        className: "text-danger",
      };
    case "cancelled":
      return {
        label: "Cancelled",
        icon: faBan,
        className: "text-secondary",
      };
    case "skipped":
      return {
        label: "Skipped",
        icon: faForward,
        className: "text-secondary",
      };
    default:
      return {
        label: run.conclusion || "Unknown",
        icon: faCircleQuestion,
        className: "text-secondary",
      };
  }
}

export default function Repo({ repo, githubUsername }) {
  const { portfolio } = getLocale();
  const topics = repo.topics ?? [];
  const canFetch = Boolean(githubUsername && repo.name);
  const [commits, setCommits] = useState([]);
  const [actionRun, setActionRun] = useState(null);
  const [isLoading, setIsLoading] = useState(canFetch);

  useEffect(() => {
    if (!canFetch) {
      return;
    }

    const fetchRepoDetails = async () => {
      try {
        setIsLoading(true);

        const [commitsData, actionsData] = await Promise.all([
          fetchGitHubData(
            `https://api.github.com/repos/${githubUsername}/${repo.name}/commits?per_page=3`
          ),
          fetchGitHubData(
            `https://api.github.com/repos/${githubUsername}/${repo.name}/actions/runs?per_page=1`
          ).catch(() => null),
        ]);

        setCommits(
          commitsData.map((commit) => ({
            sha: commit.sha,
            url: commit.html_url,
            date: commit.commit?.author?.date,
            message: commit.commit?.message,
          }))
        );

        setActionRun(mapLatestWorkflowRun(actionsData));
      } catch {
        setCommits([]);
        setActionRun(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRepoDetails();
  }, [canFetch, githubUsername, repo.name]);

  useEffect(() => {
    if (!canFetch || !actionRun || actionRun.status === "completed") {
      return;
    }

    let cancelled = false;

    const pollLatestActionRun = async () => {
      try {
        const actionsData = await fetchGitHubData(
          `https://api.github.com/repos/${githubUsername}/${repo.name}/actions/runs?per_page=1`
        );
        if (cancelled) {
          return;
        }
        setActionRun(mapLatestWorkflowRun(actionsData));
      } catch {
        // Keep the last known run state if a poll fails.
      }
    };

    const intervalId = setInterval(pollLatestActionRun, ACTIONS_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [canFetch, githubUsername, repo.name, actionRun?.status]);

  const actionStatus = getActionStatusDisplay(actionRun);

  return (
    <section className="card my-4 mx-3 p-3 card-top-border shadow-lg shadow-dark-mode-white">
      <h3 className="d-flex align-items-center gap-2 flex-wrap">
        {repo.pinned ? <FontAwesomeIcon icon={faMapPin} /> : null}
        {repo.name}
        {actionStatus ? (
          <Link
            href={actionRun.url}
            target="_blank"
            className="link-underline link-underline-opacity-0"
            aria-label={`${actionRun.name ? `${actionRun.name}: ` : ""}${actionStatus.label}`}
            title={
              [
                actionRun.name,
                actionStatus.label,
                actionRun.updatedAt
                  ? formatMyDateDetail(actionRun.updatedAt)
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")
            }
          >
            <FontAwesomeIcon
              icon={actionStatus.icon}
              spin={actionStatus.spin}
              className={actionStatus.className}
              aria-hidden="true"
            />
          </Link>
        ) : null}
      </h3>
      <h4 className="my-2">
        <Link target="_blank" href={repo.url} className="link-underline link-underline-opacity-0">
          <FontAwesomeIcon icon={faGithub} />
          Repo
        </Link>
      </h4>

      {repo.createdAt ? (
        <p className="text-body-secondary">
          {portfolio.createdAtLabel} {formatMyDateDetail(repo.createdAt)}
        </p>
      ) : null}
      {repo.language ? (
        <p>
          <span className="fw-bold">Language: </span>
          {repo.language}
        </p>
      ) : null}
      {/* Custom description Should be prioritized over repo.description and topics */}
      {repo.customDescription ? <p>{repo.customDescription}</p> : null}
      {repo.description ? <p>{repo.description}</p> : null}
      {topics.length ? (
        <div className="mb-4">
          <p>Technologies Used:</p>
          <div>
            {topics.map((topic) => <TechnologyItem key={topic} name={topic} />)}
          </div>
        </div>
      ) : null}
      {isLoading ? (
        <div>
          <h4>Recent Commits:</h4>
          <p>Loading commits...</p>
        </div>
      ) : null}
      {!isLoading && commits.length ? (
        <div>
          <h4>Recent Commits:</h4>
          <ul className="p-0">
            {commits.map((commit) => (
              <li key={commit.sha} className="list-unstyled d-flex flex-column card border-0 my-2 pb-2">
                <h5 className="d-flex flex-row justify-content-between">
                  <Link
                    href={commit.url}
                    target="_blank"
                    className="text-blue-500 hover:underline link-underline link-underline-opacity-0"
                  >
                    <FontAwesomeIcon icon={faGithub} />
                    {commit.sha.slice(0, 6)}
                  </Link>
                  {formatMyDateDetail(commit.date)}
                </h5>
                <ExpandableText
                  text={commit.message}
                  showMoreLabel={portfolio.showMoreLabel}
                  showLessLabel={portfolio.showLessLabel}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
