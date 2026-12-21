import { createMockCtx, createMockPi } from "@juicesharp/rpiv-test-utils";
import { Value } from "typebox/value";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_TOOL_DESCRIPTION, registerAskUserQuestionTool } from "./ask-user-question.ts";
import { makeQuestion, writeConfig } from "./test-fixtures.ts";

const TOOL_NAME = "ask_user_question";
const DEFAULT_PROMPT_SNIPPET =
	"Ask the user up to 4 structured questions (2-4 options each) when requirements are ambiguous";
const DEFAULT_GUIDELINES_LENGTH = 4;

function register() {
	const { pi, captured } = createMockPi();
	registerAskUserQuestionTool(pi);
	return captured.tools.get(TOOL_NAME)!;
}

describe("registered question limit", () => {
	it.each([4, 6])("keeps the schema, guidance and execution at %i until reload", async (limit) => {
		if (limit !== 4) writeConfig({ maxQuestions: limit });
		const tool = register();
		writeConfig({ maxQuestions: 1 });
		const questions = Array.from({ length: limit }, (_, i) => makeQuestion({ question: `Q${i}?` }));
		const tooMany = [...questions, makeQuestion()];
		expect(Value.Check(tool.parameters, { questions })).toBe(true);
		expect(Value.Check(tool.parameters, { questions: tooMany })).toBe(false);
		expect(tool.parameters).toMatchObject({
			properties: { questions: { maxItems: limit, description: expect.stringContaining(`1-${limit}`) } },
		});
		expect(tool.promptSnippet).toContain(`up to ${limit} structured questions`);
		expect(tool.promptGuidelines?.[0]).toContain(`up to ${limit} questions`);
		expect(tool.promptGuidelines?.join(" ")).toContain("plain text");

		const custom = vi.fn(async () => ({ answers: [], cancelled: true }));
		const ctx = createMockCtx({ hasUI: true, ui: { custom } as never });
		const execute = (batch: typeof questions) =>
			tool.execute("tc", { questions: batch }, undefined, undefined, ctx as never);
		const result = await execute(tooMany);
		expect(result.details).toMatchObject({ error: "too_many_questions" });
		expect(result.content[0]).toMatchObject({ text: expect.stringContaining(`At most ${limit} questions`) });
		expect(custom).not.toHaveBeenCalled();
		await execute(questions);
		expect(custom).toHaveBeenCalledOnce();
	});

	it.each([0, -1, 2.5, 16, "6", null, true])("falls back to four for %j", (maxQuestions) => {
		writeConfig({ maxQuestions });
		expect(register().promptSnippet).toBe(DEFAULT_PROMPT_SNIPPET);
	});

	it.each([1, 15])("allows the configured boundary %i", (maxQuestions) => {
		writeConfig({ maxQuestions });
		expect(register().parameters).toMatchObject({ properties: { questions: { maxItems: maxQuestions } } });
	});
});

describe("Built-in guidelines — custom-answer contract", () => {
	it("describes the Type something row as appended to every question without stale fallback terms", () => {
		const joined = register().promptGuidelines!.join("\n");
		expect(joined).toContain('automatically appended "Type something." row on every question');
		expect(joined).toContain("Esc to abandon");
		expect(joined).not.toContain('"Other" free-text fallback');
		expect(joined).not.toContain("Chat about this");
	});
});
it("describes the all-question custom-answer contract in the registered tool", () => {
	const { pi, captured } = createMockPi();
	registerAskUserQuestionTool(pi);
	const tool = captured.tools.get(TOOL_NAME)!;
	expect(tool.description).toContain('automatically appended "Type something." row on every question');
	expect(tool.description).toContain("reserved labels are rejected at runtime");
});

describe("registerAskUserQuestionTool — guidance overrides", () => {
	it("uses built-in defaults when no config file exists", () => {
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.promptSnippet).toBe(DEFAULT_PROMPT_SNIPPET);
		expect((tool.promptGuidelines as string[]).length).toBe(DEFAULT_GUIDELINES_LENGTH);
	});

	it("uses built-in defaults when config has no guidance field", () => {
		writeConfig({ otherField: true });
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.promptSnippet).toBe(DEFAULT_PROMPT_SNIPPET);
	});

	it("overrides promptSnippet with valid value", () => {
		writeConfig({ maxQuestions: 6, guidance: { promptSnippet: "Custom ask snippet" } });
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.promptSnippet).toBe("Custom ask snippet");
		expect(tool.promptGuidelines?.[0]).toContain("up to 6 questions");
		expect((tool.promptGuidelines as string[]).length).toBe(DEFAULT_GUIDELINES_LENGTH);
	});

	it("overrides promptGuidelines with valid value", () => {
		writeConfig({ guidance: { promptGuidelines: ["Rule one", "Rule two"] } });
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.promptSnippet).toBe(DEFAULT_PROMPT_SNIPPET);
		expect(tool.promptGuidelines).toEqual(["Rule one", "Rule two"]);
	});

	it("overrides both promptSnippet and promptGuidelines", () => {
		writeConfig({ guidance: { promptSnippet: "Custom", promptGuidelines: ["Rule"] } });
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.promptSnippet).toBe("Custom");
		expect(tool.promptGuidelines).toEqual(["Rule"]);
	});

	it("falls back to defaults on empty promptSnippet", () => {
		writeConfig({ guidance: { promptSnippet: "" } });
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.promptSnippet).toBe(DEFAULT_PROMPT_SNIPPET);
	});

	it("falls back to defaults on wrong types", () => {
		writeConfig({ guidance: { promptSnippet: 123, promptGuidelines: "not-array" } });
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.promptSnippet).toBe(DEFAULT_PROMPT_SNIPPET);
		expect((tool.promptGuidelines as string[]).length).toBe(DEFAULT_GUIDELINES_LENGTH);
	});

	it("falls back to defaults on promptGuidelines with empty string item", () => {
		writeConfig({ guidance: { promptGuidelines: ["valid", ""] } });
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect((tool.promptGuidelines as string[]).length).toBe(DEFAULT_GUIDELINES_LENGTH);
	});

	it("overrides tool description with valid value", () => {
		writeConfig({ guidance: { description: "Custom ask tool description" } });
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.description).toBe("Custom ask tool description");
		expect(tool.promptSnippet).toBe(DEFAULT_PROMPT_SNIPPET);
	});

	it("uses the built-in tool description when no config file exists", () => {
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.description).toBe(DEFAULT_TOOL_DESCRIPTION);
	});

	it("falls back to the built-in tool description on empty description", () => {
		writeConfig({ guidance: { description: "" } });
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.description).toBe(DEFAULT_TOOL_DESCRIPTION);
	});

	it("falls back to the built-in tool description on non-string description", () => {
		writeConfig({ guidance: { description: 123 } });
		const { pi, captured } = createMockPi();
		registerAskUserQuestionTool(pi);
		const tool = captured.tools.get(TOOL_NAME)!;
		expect(tool.description).toBe(DEFAULT_TOOL_DESCRIPTION);
	});
});
