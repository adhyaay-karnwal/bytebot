import { Injectable, Logger } from '@nestjs/common';
import { spawn, SpawnOptions } from 'child_process';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { NutService } from '../nut/nut.service';
import {
  ComputerAction,
  MoveMouseAction,
  TraceMouseAction,
  ClickMouseAction,
  PressMouseAction,
  DragMouseAction,
  ScrollAction,
  TypeKeysAction,
  PressKeysAction,
  TypeTextAction,
  ApplicationAction,
  Application,
  PasteTextAction,
  WriteFileAction,
  ReadFileAction,
} from '@bytebot/shared';

type LauncherAction =
  | {
      command: string;
      args?: string[];
      options?: SpawnOptions;
    }
  | {
      run: () => Promise<void> | void;
    };

type LaunchMap = Partial<Record<Application, LauncherAction>>;

@Injectable()
export class ComputerUseService {
  private readonly logger = new Logger(ComputerUseService.name);

  constructor(private readonly nutService: NutService) {}

  private getWorkspaceRoot(): string {
    return path.join(os.homedir(), 'Desktop');
  }

  private resolveUserPath(userPath: string): string {
    if (path.isAbsolute(userPath)) {
      return path.resolve(userPath);
    }

    return path.resolve(this.getWorkspaceRoot(), userPath);
  }

  private async ensureParentDirectory(targetPath: string): Promise<void> {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
  }

  private async launchDetached(
    command: string,
    args: string[] = [],
    options?: SpawnOptions,
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      try {
        const child = spawn(command, args, {
          detached: true,
          stdio: 'ignore',
          ...(options ?? {}),
        });

        child.once('error', reject);
        child.once('spawn', () => {
          child.unref();
          resolve();
        });
      } catch (error) {
        reject(error as Error);
      }
    });
  }

  private buildLaunchers(platform: NodeJS.Platform): LaunchMap {
    const workspace = this.getWorkspaceRoot();

    if (platform === 'win32') {
      return {
        firefox: {
          command: 'cmd',
          args: ['/c', 'start', '', 'firefox'],
          options: { windowsHide: true },
        },
        '1password': {
          command: 'cmd',
          args: ['/c', 'start', '', '1Password'],
          options: { windowsHide: true },
        },
        thunderbird: {
          command: 'cmd',
          args: ['/c', 'start', '', 'thunderbird'],
          options: { windowsHide: true },
        },
        vscode: {
          command: 'cmd',
          args: ['/c', 'start', '', 'code'],
          options: { windowsHide: true },
        },
        terminal: {
          command: 'cmd',
          args: ['/c', 'start', '', 'powershell'],
          options: { windowsHide: true },
        },
        directory: {
          command: 'explorer',
          args: [workspace],
          options: { windowsHide: true },
        },
        desktop: {
          run: () =>
            this.launchDetached(
              'powershell',
              [
                '-NoProfile',
                '-Command',
                '(New-Object -ComObject Shell.Application).ToggleDesktop()',
              ],
              { windowsHide: true },
            ),
        },
      };
    }

    if (platform === 'darwin') {
      return {
        firefox: { command: 'open', args: ['-a', 'Firefox'] },
        '1password': { command: 'open', args: ['-a', '1Password'] },
        thunderbird: { command: 'open', args: ['-a', 'Thunderbird'] },
        vscode: { command: 'open', args: ['-a', 'Visual Studio Code'] },
        terminal: { command: 'open', args: ['-a', 'Terminal'] },
        directory: { command: 'open', args: [workspace] },
        desktop: {
          run: () =>
            this.launchDetached('osascript', [
              '-e',
              'tell application "System Events" to key code 103',
            ]),
        },
      };
    }

    return {
      firefox: { command: 'firefox' },
      '1password': { command: '1password' },
      thunderbird: { command: 'thunderbird' },
      vscode: { command: 'code' },
      terminal: {
        command: 'bash',
        args: ['-lc', 'xdg-terminal || gnome-terminal || konsole || xterm'],
      },
      directory: { command: 'xdg-open', args: [workspace] },
      desktop: {
        run: () =>
          this.launchDetached('bash', [
            '-lc',
            'xdotool key Super+d || true',
          ]),
      },
    };
  }

  async action(params: ComputerAction): Promise<any> {
    this.logger.log(`Executing computer action: ${params.action}`);

    switch (params.action) {
      case 'move_mouse': {
        await this.moveMouse(params);
        break;
      }
      case 'trace_mouse': {
        await this.traceMouse(params);
        break;
      }
      case 'click_mouse': {
        await this.clickMouse(params);
        break;
      }
      case 'press_mouse': {
        await this.pressMouse(params);
        break;
      }
      case 'drag_mouse': {
        await this.dragMouse(params);
        break;
      }

      case 'scroll': {
        await this.scroll(params);
        break;
      }
      case 'type_keys': {
        await this.typeKeys(params);
        break;
      }
      case 'press_keys': {
        await this.pressKeys(params);
        break;
      }
      case 'type_text': {
        await this.typeText(params);
        break;
      }
      case 'paste_text': {
        await this.pasteText(params);
        break;
      }
      case 'wait': {
        const waitParams = params;
        await this.delay(waitParams.duration);
        break;
      }
      case 'screenshot':
        return this.screenshot();

      case 'cursor_position':
        return this.cursor_position();

      case 'application': {
        await this.application(params);
        break;
      }

      case 'write_file': {
        return this.writeFile(params);
      }

      case 'read_file': {
        return this.readFile(params);
      }

      default:
        throw new Error(
          `Unsupported computer action: ${(params as any).action}`,
        );
    }
  }

  private async moveMouse(action: MoveMouseAction): Promise<void> {
    await this.nutService.mouseMoveEvent(action.coordinates);
  }

  private async traceMouse(action: TraceMouseAction): Promise<void> {
    const { path, holdKeys } = action;

    // Move to the first coordinate
    await this.nutService.mouseMoveEvent(path[0]);

    // Hold keys if provided
    if (holdKeys) {
      await this.nutService.holdKeys(holdKeys, true);
    }

    // Move to each coordinate in the path
    for (const coordinates of path) {
      await this.nutService.mouseMoveEvent(coordinates);
    }

    // Release hold keys
    if (holdKeys) {
      await this.nutService.holdKeys(holdKeys, false);
    }
  }

  private async clickMouse(action: ClickMouseAction): Promise<void> {
    const { coordinates, button, holdKeys, clickCount } = action;

    // Move to coordinates if provided
    if (coordinates) {
      await this.nutService.mouseMoveEvent(coordinates);
    }

    // Hold keys if provided
    if (holdKeys) {
      await this.nutService.holdKeys(holdKeys, true);
    }

    // Perform clicks
    if (clickCount > 1) {
      // Perform multiple clicks
      for (let i = 0; i < clickCount; i++) {
        await this.nutService.mouseClickEvent(button);
        await this.delay(150);
      }
    } else {
      // Perform a single click
      await this.nutService.mouseClickEvent(button);
    }

    // Release hold keys
    if (holdKeys) {
      await this.nutService.holdKeys(holdKeys, false);
    }
  }

  private async pressMouse(action: PressMouseAction): Promise<void> {
    const { coordinates, button, press } = action;

    // Move to coordinates if provided
    if (coordinates) {
      await this.nutService.mouseMoveEvent(coordinates);
    }

    // Perform press
    if (press === 'down') {
      await this.nutService.mouseButtonEvent(button, true);
    } else {
      await this.nutService.mouseButtonEvent(button, false);
    }
  }

  private async dragMouse(action: DragMouseAction): Promise<void> {
    const { path, button, holdKeys } = action;

    // Move to the first coordinate
    await this.nutService.mouseMoveEvent(path[0]);

    // Hold keys if provided
    if (holdKeys) {
      await this.nutService.holdKeys(holdKeys, true);
    }

    // Perform drag
    await this.nutService.mouseButtonEvent(button, true);
    for (const coordinates of path) {
      await this.nutService.mouseMoveEvent(coordinates);
    }
    await this.nutService.mouseButtonEvent(button, false);

    // Release hold keys
    if (holdKeys) {
      await this.nutService.holdKeys(holdKeys, false);
    }
  }

  private async scroll(action: ScrollAction): Promise<void> {
    const { coordinates, direction, scrollCount, holdKeys } = action;

    // Move to coordinates if provided
    if (coordinates) {
      await this.nutService.mouseMoveEvent(coordinates);
    }

    // Hold keys if provided
    if (holdKeys) {
      await this.nutService.holdKeys(holdKeys, true);
    }

    // Perform scroll
    for (let i = 0; i < scrollCount; i++) {
      await this.nutService.mouseWheelEvent(direction, 1);
      await new Promise((resolve) => setTimeout(resolve, 150));
    }

    // Release hold keys
    if (holdKeys) {
      await this.nutService.holdKeys(holdKeys, false);
    }
  }

  private async typeKeys(action: TypeKeysAction): Promise<void> {
    const { keys, delay } = action;
    await this.nutService.sendKeys(keys, delay);
  }

  private async pressKeys(action: PressKeysAction): Promise<void> {
    const { keys, press } = action;
    await this.nutService.holdKeys(keys, press === 'down');
  }

  private async typeText(action: TypeTextAction): Promise<void> {
    const { text, delay } = action;
    await this.nutService.typeText(text, delay);
  }

  private async pasteText(action: PasteTextAction): Promise<void> {
    const { text } = action;
    await this.nutService.pasteText(text);
  }

  private async delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async screenshot(): Promise<{ image: string }> {
    this.logger.log(`Taking screenshot`);
    const buffer = await this.nutService.screendump();
    return { image: `${buffer.toString('base64')}` };
  }

  private async cursor_position(): Promise<{ x: number; y: number }> {
    this.logger.log(`Getting cursor position`);
    return await this.nutService.getCursorPosition();
  }

  private async application(action: ApplicationAction): Promise<void> {
    const platform = os.platform();

    try {
      const launchers = this.buildLaunchers(platform);
      const launcher = launchers[action.application];

      if (!launcher) {
        this.logger.warn(
          `No launcher configured for ${action.application} on ${platform}`,
        );
        return;
      }

      if ('run' in launcher) {
        await launcher.run();
        return;
      }

      await this.launchDetached(
        launcher.command,
        launcher.args ?? [],
        launcher.options,
      );
      this.logger.log(`Application ${action.application} launched`);
    } catch (error) {
      this.logger.error(
        `Failed to launch ${action.application}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  private async writeFile(
    action: WriteFileAction,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const buffer = Buffer.from(action.data, 'base64');
      const targetPath = this.resolveUserPath(action.path);

      await this.ensureParentDirectory(targetPath);
      await fs.writeFile(targetPath, buffer);

      this.logger.log(`File written successfully to: ${targetPath}`);
      return {
        success: true,
        message: `File written successfully to: ${targetPath}`,
      };
    } catch (error) {
      this.logger.error(
        `Error writing file: ${(error as Error).message}`,
        (error as Error).stack,
      );
      return {
        success: false,
        message: `Error writing file: ${(error as Error).message}`,
      };
    }
  }

  private async readFile(action: ReadFileAction): Promise<{
    success: boolean;
    data?: string;
    name?: string;
    size?: number;
    mediaType?: string;
    message?: string;
  }> {
    try {
      const targetPath = this.resolveUserPath(action.path);
      const buffer = await fs.readFile(targetPath);
      const stats = await fs.stat(targetPath);

      const base64Data = buffer.toString('base64');
      const fileName = path.basename(targetPath);

      const ext = path.extname(targetPath).toLowerCase().slice(1);
      const mimeTypes: Record<string, string> = {
        pdf: 'application/pdf',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        doc: 'application/msword',
        txt: 'text/plain',
        html: 'text/html',
        json: 'application/json',
        xml: 'text/xml',
        csv: 'text/csv',
        rtf: 'application/rtf',
        odt: 'application/vnd.oasis.opendocument.text',
        epub: 'application/epub+zip',
        png: 'image/png',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        webp: 'image/webp',
        gif: 'image/gif',
        svg: 'image/svg+xml',
      };

      const mediaType = mimeTypes[ext] || 'application/octet-stream';

      this.logger.log(`File read successfully from: ${targetPath}`);
      return {
        success: true,
        data: base64Data,
        name: fileName,
        size: stats.size,
        mediaType,
      };
    } catch (error) {
      this.logger.error(
        `Error reading file: ${(error as Error).message}`,
        (error as Error).stack,
      );
      return {
        success: false,
        message: `Error reading file: ${(error as Error).message}`,
      };
    }
  }
}
