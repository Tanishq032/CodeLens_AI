import Parser from 'tree-sitter';
// @ts-ignore
import TypeScript from 'tree-sitter-typescript';
import { logger } from '../config/logger';

export interface ParsedFunction {
  name: string;
  startLine: number;
  endLine: number;
  code: string;
}

export interface ParsedImport {
  source: string;
  identifiers: string[];
}

export interface ParseResult {
  functions: ParsedFunction[];
  imports: ParsedImport[];
  exports: string[];
}

class ASTParser {
  private parser: Parser;

  constructor() {
    this.parser = new Parser();
    // Default to TypeScript/JavaScript parser
    this.parser.setLanguage(TypeScript.tsx);
  }

  /**
   * Parse a file and extract structural information
   */
  public parseFile(content: string, filename: string): ParseResult {
    try {
      // In a real multi-lang setup, we would switch language based on extension
      const tree = this.parser.parse(content);
      const rootNode = tree.rootNode;

      const result: ParseResult = {
        functions: [],
        imports: [],
        exports: [],
      };

      // Extract Functions
      const functionNodes = rootNode.descendantsOfType(['function_declaration', 'arrow_function', 'method_definition']);
      for (const node of functionNodes) {
        let name = 'anonymous';
        if (node.type === 'function_declaration' || node.type === 'method_definition') {
          const nameNode = node.childForFieldName('name');
          if (nameNode) name = nameNode.text;
        } else if (node.type === 'arrow_function') {
          // If it's part of a variable declarator, get the name
          if (node.parent?.type === 'variable_declarator') {
            const nameNode = node.parent.childForFieldName('name');
            if (nameNode) name = nameNode.text;
          }
        }

        result.functions.push({
          name,
          startLine: node.startPosition.row,
          endLine: node.endPosition.row,
          code: content.slice(node.startIndex, node.endIndex),
        });
      }

      // Extract Imports
      const importNodes = rootNode.descendantsOfType('import_statement');
      for (const node of importNodes) {
        const sourceNode = node.childForFieldName('source');
        if (sourceNode) {
          result.imports.push({
            source: sourceNode.text.replace(/['"]/g, ''),
            identifiers: [], // Could be expanded to parse specific imported identifiers
          });
        }
      }

      return result;
    } catch (error) {
      logger.error({ err: error, filename }, 'Failed to parse AST for file');
      return { functions: [], imports: [], exports: [] };
    }
  }

  /**
   * Fast method just to check if a file has valid syntax
   */
  public isValidSyntax(content: string): boolean {
    const tree = this.parser.parse(content);
    return !tree.rootNode.hasError();
  }
}

export const astParser = new ASTParser();
