/* Registo de serviços. Para integrar o backend, substituir cada Mock* por
   uma implementação Api* que respeite o mesmo contrato (services/contracts). */
import type {
  AdministrationService, ApprovalService, CommunicationService, ContractService, CorrespondenceService, DepartmentService, DocumentService,
  EmployeeService, MeetingService, NotificationService, ProcessService, TaskService, WorkflowService,
} from "./contracts";
import { MockApprovalService, MockDocumentService } from "./mock/documents";
import {
  MockAdministrationService, MockCommunicationService, MockContractService, MockCorrespondenceService, MockDepartmentService, MockEmployeeService,
  MockMeetingService, MockNotificationService, MockTaskService,
} from "./mock/others";
import { MockProcessService, MockWorkflowService } from "./mock/processes";

export interface ServiceRegistry {
  documents: DocumentService;
  approvals: ApprovalService;
  processes: ProcessService;
  workflows: WorkflowService;
  departments: DepartmentService;
  employees: EmployeeService;
  contracts: ContractService;
  correspondence: CorrespondenceService;
  tasks: TaskService;
  meetings: MeetingService;
  communication: CommunicationService;
  notifications: NotificationService;
  administration: AdministrationService;
}

export const services: ServiceRegistry = {
  documents: new MockDocumentService(),
  approvals: new MockApprovalService(),
  processes: new MockProcessService(),
  workflows: new MockWorkflowService(),
  departments: new MockDepartmentService(),
  employees: new MockEmployeeService(),
  contracts: new MockContractService(),
  correspondence: new MockCorrespondenceService(),
  tasks: new MockTaskService(),
  meetings: new MockMeetingService(),
  communication: new MockCommunicationService(),
  notifications: new MockNotificationService(),
  administration: new MockAdministrationService(),
};

export { markInboxRead, setInboxState } from "./mock/others";
export type * from "./contracts";
