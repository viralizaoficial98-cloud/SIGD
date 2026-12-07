/* Registo de serviços. Para integrar o backend, substituir cada Mock* por
   uma implementação Api* que respeite o mesmo contrato (services/contracts). */
import type {
  AdministrationService, ApprovalService, CommunicationService, ContractService, DepartmentService, DocumentService,
  EmployeeService, MeetingService, NotificationService, ProcessService, RegistryService, SignatureService, MessageService, CallService, ClarificationService, TaskService, WorkflowService,
} from "./contracts";
import { MockApprovalService, MockDocumentService } from "./mock/documents";
import {
  MockAdministrationService, MockCommunicationService, MockContractService, MockDepartmentService, MockEmployeeService,
  MockMeetingService, MockNotificationService, MockTaskService,
} from "./mock/others";
import { MockProcessService, MockWorkflowService } from "./mock/processes";
import { MockSignatureService } from "./mock/signatures";
import { MockRegistryService } from "./mock/registry";
import { MockCallService, MockClarificationService, MockMessageService } from "./mock/messages";

export interface ServiceRegistry {
  documents: DocumentService;
  approvals: ApprovalService;
  processes: ProcessService;
  workflows: WorkflowService;
  departments: DepartmentService;
  employees: EmployeeService;
  contracts: ContractService;
  registry: RegistryService;
  messages: MessageService;
  calls: CallService;
  clarifications: ClarificationService;
  tasks: TaskService;
  meetings: MeetingService;
  communication: CommunicationService;
  notifications: NotificationService;
  administration: AdministrationService;
  signatures: SignatureService;
}

export const services: ServiceRegistry = {
  documents: new MockDocumentService(),
  approvals: new MockApprovalService(),
  processes: new MockProcessService(),
  workflows: new MockWorkflowService(),
  departments: new MockDepartmentService(),
  employees: new MockEmployeeService(),
  contracts: new MockContractService(),
  registry: new MockRegistryService(),
  messages: new MockMessageService(),
  calls: new MockCallService(),
  clarifications: new MockClarificationService(),
  tasks: new MockTaskService(),
  meetings: new MockMeetingService(),
  communication: new MockCommunicationService(),
  notifications: new MockNotificationService(),
  administration: new MockAdministrationService(),
  signatures: new MockSignatureService(),
};

export { markInboxRead, setInboxState } from "./mock/others";
export type * from "./contracts";
