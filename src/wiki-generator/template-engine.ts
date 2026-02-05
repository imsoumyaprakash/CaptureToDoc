import type { WorkflowSession, CapturedStep } from '../utils/types';

function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleString();
}

function getActionDescription(step: CapturedStep): string {
  const element = step.element;
  const elementDesc = element.text || element.placeholder || element.ariaLabel || element.tagName;

  switch (step.type) {
    case 'click':
      return `Click on "${elementDesc}"`;
    case 'input':
      return `Enter "${step.element.value}" in "${elementDesc}"`;
    case 'select':
      return `Select "${step.element.value}" from "${elementDesc}"`;
    case 'submit':
      return `Submit form`;
    case 'navigation':
      return `Navigate to page`;
    case 'scroll':
      return `Scroll on page`;
    default:
      return `Perform action on "${elementDesc}"`;
  }
}

export function generateMarkdown(session: WorkflowSession): string {
  let markdown = `# ${session.name}\n\n`;
  markdown += `> Created: ${formatTimestamp(session.createdAt)}\n\n`;
  markdown += `## Overview\n\n`;
  markdown += `This workflow contains ${session.steps.length} steps.\n\n`;
  markdown += `## Steps\n\n`;

  session.steps.forEach((step, index) => {
    markdown += `### Step ${index + 1}: ${getActionDescription(step)}\n\n`;
    markdown += `**Page:** ${step.pageTitle}\n\n`;
    markdown += `**URL:** ${step.url}\n\n`;
    markdown += `**Element:** \`${step.element.selector}\`\n\n`;

    if (step.screenshot) {
      markdown += `![Screenshot](${step.screenshot})\n\n`;
    }

    markdown += `---\n\n`;
  });

  return markdown;
}

export function generateHTML(session: WorkflowSession): string {
  const stepsHTML = session.steps.map((step, index) => `
    <div class="step">
      <div class="step-header">
        <span class="step-number">${index + 1}</span>
        <h3>${getActionDescription(step)}</h3>
      </div>
      <div class="step-details">
        <p><strong>Page:</strong> ${step.pageTitle}</p>
        <p><strong>URL:</strong> <a href="${step.url}" target="_blank">${step.url}</a></p>
        <p><strong>Element:</strong> <code>${step.element.selector}</code></p>
      </div>
      ${step.screenshot ? `<img src="${step.screenshot}" alt="Step ${index + 1} screenshot" class="screenshot"/>` : ''}
    </div>
  `).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${session.name}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 900px;
      margin: 0 auto;
      padding: 40px 20px;
      background: #f8f9fa;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px;
      border-radius: 16px;
      margin-bottom: 30px;
    }
    .header h1 { font-size: 2rem; margin-bottom: 10px; }
    .header .meta { opacity: 0.9; font-size: 0.9rem; }
    .overview {
      background: white;
      padding: 24px;
      border-radius: 12px;
      margin-bottom: 30px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
    }
    .step {
      background: white;
      padding: 24px;
      border-radius: 12px;
      margin-bottom: 20px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
    }
    .step-header {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 16px;
    }
    .step-number {
      width: 36px;
      height: 36px;
      background: #667eea;
      color: white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
    }
    .step-header h3 { font-size: 1.1rem; color: #333; }
    .step-details { margin-bottom: 16px; }
    .step-details p { margin-bottom: 8px; color: #666; }
    .step-details code {
      background: #f1f3f4;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.85rem;
    }
    .step-details a { color: #667eea; }
    .screenshot {
      width: 100%;
      border-radius: 8px;
      border: 1px solid #e0e0e0;
      margin-top: 16px;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${session.name}</h1>
    <div class="meta">Created: ${formatTimestamp(session.createdAt)}</div>
  </div>
  <div class="overview">
    <h2>Overview</h2>
    <p>This workflow contains <strong>${session.steps.length}</strong> steps.</p>
  </div>
  ${stepsHTML}
</body>
</html>`;
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportAsMarkdown(session: WorkflowSession): void {
  const markdown = generateMarkdown(session);
  const filename = `${session.name.replace(/[^a-z0-9]/gi, '_')}.md`;
  downloadFile(markdown, filename, 'text/markdown');
}

export function exportAsHTML(session: WorkflowSession): void {
  const html = generateHTML(session);
  const filename = `${session.name.replace(/[^a-z0-9]/gi, '_')}.html`;
  downloadFile(html, filename, 'text/html');
}
