import { inject } from '@angular/core';
import { A2UIClientEventMessage, CopilotKit, injectAgentStore } from '@copilotkit/angular';

/**
 * Returns a function that lets the agent answer a button of a generated
 * surface (for example, picking a cuisine). It resolves to false if the agent
 * could not answer. Call it in an injection context.
 */
export function injectA2UIActionForwarder(): (event: A2UIClientEventMessage) => Promise<boolean> {
  const copilotKit = inject(CopilotKit);
  const agentStore = injectAgentStore('default');

  return async (event) => {
    const { core } = copilotKit;
    const agent = agentStore().agent;
    if (agent.isRunning) return true;
    try {
      core.setProperties({ ...core.properties, a2uiAction: event });
      await core.runAgent({ agent });
      return true;
    } catch (error) {
      console.error(error);
      return false;
    } finally {
      const { a2uiAction: _a2uiAction, ...rest } = core.properties;
      core.setProperties(rest);
    }
  };
}
