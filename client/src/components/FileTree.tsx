import React, { useState } from 'react';
import { Folder, File, ChevronRight, ChevronDown } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  children?: FileNode[];
}

interface FileTreeProps {
  data: FileNode[];
  onSelectFile: (path: string) => void;
  activePath?: string | null;
}

// Helper to convert flat github tree to nested tree
export function buildNestedTree(flatTree: any[]): FileNode[] {
  const root: FileNode[] = [];
  const map: Record<string, FileNode> = {};

  flatTree.forEach((node) => {
    map[node.path] = {
      name: node.name,
      path: node.path,
      type: node.type,
      size: node.size,
      children: node.type === 'directory' ? [] : undefined,
    };
  });

  flatTree.forEach((node) => {
    const parts = node.path.split('/');
    if (parts.length === 1) {
      root.push(map[node.path]);
    } else {
      parts.pop();
      const parentPath = parts.join('/');
      if (map[parentPath] && map[parentPath].children) {
        map[parentPath].children!.push(map[node.path]);
      } else {
        // If parent dir is missing in the tree for some reason, just push to root
        root.push(map[node.path]);
      }
    }
  });

  // Sort directories first
  const sortTree = (nodes: FileNode[]) => {
    nodes.sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'directory' ? -1 : 1;
    });
    nodes.forEach(n => {
      if (n.children) sortTree(n.children);
    });
  };
  sortTree(root);

  return root;
}

const TreeNode: React.FC<{
  node: FileNode;
  level: number;
  onSelect: (path: string) => void;
  activePath?: string | null;
}> = ({ node, level, onSelect, activePath }) => {
  const [isOpen, setIsOpen] = useState(level < 1); // Auto open root dirs
  const { theme } = useTheme();
  
  const isDir = node.type === 'directory';
  const isActive = activePath === node.path;

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDir) {
      setIsOpen(!isOpen);
    } else {
      onSelect(node.path);
    }
  };

  return (
    <div>
      <div 
        className={`flex items-center py-1 px-2 cursor-pointer text-sm hover:bg-slate-200 dark:hover:bg-slate-800 rounded-sm transition-colors
          ${isActive ? (theme === 'dark' ? 'bg-indigo-900/50 text-indigo-300' : 'bg-indigo-100 text-indigo-700') : 'text-slate-700 dark:text-slate-300'}`}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={handleToggle}
      >
        <div className="w-4 h-4 mr-1 flex items-center justify-center opacity-70">
          {isDir ? (
            isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />
          ) : null}
        </div>
        {isDir ? (
          <Folder className="w-4 h-4 mr-2 text-blue-500 opacity-80" />
        ) : (
          <File className="w-4 h-4 mr-2 text-slate-400" />
        )}
        <span className="truncate">{node.name}</span>
      </div>

      {isDir && isOpen && node.children && (
        <div>
          {node.children.map(child => (
            <TreeNode 
              key={child.path} 
              node={child} 
              level={level + 1} 
              onSelect={onSelect} 
              activePath={activePath} 
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const FileTree: React.FC<FileTreeProps> = ({ data, onSelectFile, activePath }) => {
  if (!data || data.length === 0) {
    return <div className="text-sm text-slate-500 p-4">No files available.</div>;
  }

  return (
    <div className="py-2">
      {data.map(node => (
        <TreeNode 
          key={node.path} 
          node={node} 
          level={0} 
          onSelect={onSelectFile} 
          activePath={activePath} 
        />
      ))}
    </div>
  );
};
